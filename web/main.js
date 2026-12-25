import "./sliderbox.js"; // a box to type the exact value beside every slider
import { initDaily } from "./daily.js";
import { initExplorer } from "./explorer.js";
import { track, trackOnce, trackLoadTime, startSessionStats, startTechStats, trackShareArrival } from "./stats.js";
import { initConstellations } from "./constellations.js";
import { initAtlas, ATLAS_TEXT } from "./atlas.js";
import { initAuth } from "./auth.js";
import { initTrips } from "./trips.js";
import { initExtras } from "./extras.js";
let extras = null; // "more to see" at some discoveries, made below
import { initEvents } from "./events.js";
import { initUniverse } from "./universe.js";
import { initJournal } from "./journal.js";
import { initMyStar } from "./mystar.js";
import { initBirthSky, sunConstellation, storedBirthDate } from "./birthsky.js";
import { drawDock, drawLevel } from "./dockart.js";
import { MOONS, moonScale, moonName, facingRotation } from "./moons.js";
import { initLearn, LEARN_TEXT } from "./learn.js";
import { initDiscoveries } from "./discoveries.js";
import { autoVoice, setAutoVoice, isReading, say, readAloud, stopReading } from "./speak.js";
import { habExtras, createHabCards } from "./habextras.js";
import { initAmbient } from "./atmosphere.js"; // also writes a fact on the loading screen at once
import { initDailyFlight, FLIGHT_TEXT } from "./dailyflight.js";
import { initZoneGame, ZONE_TEXT } from "./zonegame.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import {
  C_AU_PER_DAY, C_KMS, LY_PER_AU, SPECTRAL, SPEEDS, TRAVEL_UI,
  boardSeconds, filmSeconds, lorentz, solveIntercept, spectralClass,
} from "./travel.js";
import { buildStory, duration, planetType, PLANET_TYPES, slug, solarName, UI } from "./story.js";
import { memReport, memWatch } from "./memlog.js";
memReport(); // (a note if the last visit of a heavy scene ended with the page closed by the system)

const DEFAULT_RADIUS = 1; // solar radii, display only, used where st_rad is missing

// A page opened with ?safe in the address draws in the plainest way (no smoothing of the edges, no glow, normal colour depth instead of a float
// image). It is for finding out whether a picture error on one computer comes from the graphics driver: a black rectangle over the map.
const SAFE = new URLSearchParams(location.search).has("safe");
// A phone holds far less on its graphics card than a computer: an iPhone closed the whole page when the Moon base was opened over the map (the map alone
// held 330 MB of pictures, five of them 4096 wide). On a phone no picture is put on the card wider than 2048 (a quarter of the memory), in every scene,
// and while a scene of the island covers the map the pictures of the map are taken off the card (they come back by themselves when the map is drawn).
const PHONE_GPU = Math.min(window.innerWidth, window.innerHeight) < 700;
if (PHONE_GPU) {
  const load = THREE.TextureLoader.prototype.load;
  THREE.TextureLoader.prototype.load = function (url, onLoad, onProgress, onError) {
    return load.call(this, url, (t) => (shrinkPicture(t, 2048), onLoad?.(t)), onProgress, onError);
  };
}
function shrinkPicture(t, max) {
  const im = t.image;
  if (!im?.width || Math.max(im.width, im.height) <= max) return;
  const k = max / Math.max(im.width, im.height);
  const c = document.createElement("canvas");
  c.width = Math.round(im.width * k);
  c.height = Math.round(im.height * k);
  c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
  t.image = c; // (the big picture itself is let go)
  t.needsUpdate = true;
}
const canvas = document.getElementById("map");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !SAFE });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, PHONE_GPU ? 1.5 : 2));

const scene = new THREE.Scene();
// The near plane is small because the planet close-up puts the camera a few hundredths of a unit away.
const camera = new THREE.PerspectiveCamera(60, 1, 0.01, 100000);
// for making the pictures of the discoveries (src/ and a browser): with ?dev in the address the scene can be reached from the console
if (new URLSearchParams(location.search).has("dev")) window.__se = { scene, renderer, camera, get exhibit() { return exhibit; }, get cards() { return habCards; }, get peek() { return { start: peekStart, end: peekEnd, system: activeExo, current, ring }; }, get tour() { return tourAnim && { ...tourAnim, flight: !!flight, playing, reading: isReading(), trip: !!trip, hidden: tourBar.hidden }; } };
camera.position.set(0, 0, 60);

// The picture goes through a small chain: the scene is drawn into a float image (with 4x smoothing of the
// edges), a bloom pass adds a soft glow around the bright parts (Sun, bright stars, the sun glint on the
// sea), and the last pass applies a film like tone curve and turns the result into screen colours. The
// shaders that write screen colours themselves (the star dots) convert to linear light first, see there.
const composer = new EffectComposer(
  renderer,
  new THREE.WebGLRenderTarget(1, 1, { type: SAFE ? THREE.UnsignedByteType : THREE.HalfFloatType, samples: SAFE ? 0 : 4 })
);
composer.addPass(new RenderPass(scene, camera));
// Star streaks at high speed: every pixel is smeared outwards from the middle of the screen, keeping the
// brightest sample (max, not the average) so a faint dot becomes a sharp streak instead of fading away.
// The pass is switched off when the strength is zero, so normal flying costs nothing.
const warpPass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uStrength: { value: 0 }, uCenter: { value: new THREE.Vector2(0.5, 0.5) } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uStrength;
    uniform vec2 uCenter; // where the direction of flight is on the screen, see stepWarp
    varying vec2 vUv;
    void main() {
      vec2 dir = vUv - uCenter;
      vec3 base = texture2D(tDiffuse, vUv).rgb;
      vec3 best = base;
      // 32 samples along the line to the centre, each one moved by a different small random amount per pixel (dithering): with a few
      // fixed samples a streak was a row of beads, now it is a smooth thin line.
      float jitter = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453);
      for (int i = 0; i < 32; i++) {
        float t = (float(i) + jitter) / 32.0;
        vec3 s = texture2D(tDiffuse, uCenter + dir * (1.0 - uStrength * 0.2 * t)).rgb;
        best = max(best, s * (1.0 - 0.8 * t));
      }
      gl_FragColor = vec4(mix(base, best, min(1.0, uStrength * 1.6)), 1.0);
    }`,
});
warpPass.enabled = false;
composer.addPass(warpPass);
// Soft motion blur for the first flight of the camera, the one of the start (flight.blur, see the end of this file; the trips have their own streaks
// below): the picture is smeared a little towards the
// point that the camera flies to, most where the flight is fastest, and the average of the samples is taken (not the maximum like the streaks
// above), so it is a soft zoom blur and no lines. Switched off when there is no flight, then it costs nothing.
const motionPass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uStrength: { value: 0 }, uCenter: { value: new THREE.Vector2(0.5, 0.5) } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uStrength;
    uniform vec2 uCenter;
    varying vec2 vUv;
    void main() {
      vec2 dir = (vUv - uCenter) * uStrength;
      float jitter = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; // a different offset per pixel, so the steps do not show
      vec3 sum = vec3(0.0);
      for (int i = 0; i < 10; i++) sum += texture2D(tDiffuse, vUv - dir * ((float(i) + jitter) / 10.0)).rgb;
      gl_FragColor = vec4(sum / 10.0, 1.0);
    }`,
});
motionPass.enabled = false;
composer.addPass(motionPass);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.5, 0.92); // strength, radius, threshold
bloomPass.enabled = !SAFE;
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.minDistance = 0.02; // lets the close-up get near a planet that is only 0.015 units wide

// Distances run from 4 to 28000 ly. A square root squeezes the far field so the
// neighbourhood stays readable. The direction of every star is unchanged.
let compressed = true;
// Two modes. The explanation mode (the default) squeezes distances (square root) and draws the planets bigger, so everything fits on the
// screen. The real scale shows real distances and real sizes: 1 AU is REAL_K map units, which keeps the Sun at the radius it is drawn with
// (0.08), and the planets and the Moon follow from their real radii and distances. The stars are then a sky (directions only, on a sphere
// of SKY_RADIUS around the camera), because at real distances the other stars are light years away and the picture would have no depth.
let realScale = false;
// In the real scale one system is shown at a time, with the real sizes and orbits: the Solar System (realHome is null) or the system of a
// host star (realHome is that star). Going to another star is a cut, not a flight: at real distances the stars are light years apart,
// which no picture can show. The other stars are a sky seen from the home star (directions only).
let realHome = null;
const REAL_K = 0.08 / 0.00465047; // map units per AU: the drawn radius of the Sun over the real one in AU
const SKY_RADIUS = 5000;
let zoneOn = true; // the green candidate zone, a switch in the settings
function toMapPosition(star, out) {
  if (realScale) {
    const dx = star.x - (realHome?.x ?? 0);
    const dy = star.y - (realHome?.y ?? 0);
    const dz = star.z - (realHome?.z ?? 0);
    const rr = Math.hypot(dx, dy, dz);
    if (rr === 0) return out.set(0, 0, 0); // the home star is in the middle
    const sky = SKY_RADIUS / rr;
    return out.set(dx * sky, dz * sky, -dy * sky);
  }
  const r = Math.hypot(star.x, star.y, star.z);
  if (r === 0) return out.set(0, 0, 0);
  const k = compressed ? Math.sqrt(r) / r : 1 / 10;
  // The data uses z as "north"; three.js has y up, so the axes are swapped.
  return out.set(star.x * k, star.z * k, -star.y * k);
}

// One draw call for all points: size and colour live in per-vertex attributes.
// Additive blending adds the light of overlapping stars up, so crowded areas glow like a
// star field instead of hiding each other.
const STAR_CALM = { value: 1 };
const material = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uCalm: STAR_CALM,
    uCamera: { value: new THREE.Vector3() }, // the camera in real light years, updated every frame
    uMagRef: { value: 14 },
  },
  vertexShader: `
    uniform float uCalm; // 0 on a flight of the trail: no star swells as the camera rushes past it
    uniform vec3 uCamera;
    attribute float size;
    attribute float glow;
    attribute vec3 color;
    attribute vec3 truePos; // the real position in light years
    attribute float match;  // 1 normally, below 1 for the stars that a filter leaves out
    attribute float absmag; // how bright the star really is (absolute magnitude), from its radius and temperature
    uniform float uMagRef;  // the apparent magnitude that shows at about 60 % brightness, see updateCameraReal
    varying vec3 vColor;
    varying float vGlow;
    varying float vSpike; // 0 for most stars, up to 1 for the brightest ones, which get a cross
    varying float vRatio; // the part of the sprite that the star body fills (the cross needs a larger sprite)
    varying vec3 vTint;
    void main() {
      // Real brightness, as for the Gaia stars: the apparent magnitude m = M + 5 log10(d / 10 pc) tells how bright
      // the star looks from the camera, so a bright giant stands out and a faint dwarf is a dim dot, and far
      // stars fade with the square of the distance. A far crowd like the Kepler field (more than 2,000 hosts in
      // one small patch of sky, with the gaps between the sensors of its camera) becomes a soft shimmer instead
      // of a crisp grid. The floor keeps every host of the map visible as a faint dot.
      float dpc = max(length(truePos - uCamera), 0.3) / 3.2616;
      float m = absmag + 5.0 * log(dpc) / log(10.0) - 5.0;
      float fade = max(1.0 - exp(-pow(10.0, -0.4 * (m - uMagRef))), 0.18);
      float shown = match < 0.0 ? 0.0 : mix(0.1, 1.0, match);   // a star that a filter leaves out is dimmed a lot (match 0) or hidden (match -1)
      vColor = (glow > 0.5 ? color : color * fade) * shown;
      vGlow = glow;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      // A glowing star gets a larger sprite, because the halo needs room to fade out.
      // Every other star stays a small plain dot. Both are capped: from a system the stars close by on the map (from Proxima: Alpha
      // Centauri A and B) grew into big white discs; up close a star is drawn by its system anyway.
      float body = glow > 0.5 ? clamp(size * 260.0 / -mv.z, 8.0, mix(11.0, 64.0, uCalm)) : clamp(size * 100.0 / -mv.z, mix(1.6, 2.5, fade), mix(4.0, 16.0, uCalm));
      // Diffraction spikes: a telescope shows a cross on bright stars (from the struts that hold its mirror). The
      // cross is an effect of the optics, not a part of the star. It starts on the stars that look about 5 magnitudes
      // brighter than the faintest ones shown and is full from 8.5 magnitudes brighter, so only the clear points get one.
      vSpike = smoothstep(uMagRef - 5.0, uMagRef - 8.5, m) * step(0.5, match) * step(0.5, uCalm);
      float sprite = mix(body, max(body, 46.0), vSpike);
      vRatio = body / sprite;
      vTint = mix(color, vec3(1.0), 0.45) * max(match, 0.0);
      gl_PointSize = sprite;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    varying vec3 vColor;
    varying float vGlow;
    varying float vSpike;
    varying float vRatio;
    varying vec3 vTint;
    void main() {
      vec2 p = (gl_PointCoord - 0.5) * 2.0;
      float d = length(p) / vRatio; // 0 in the middle, 1 at the edge of the star body
      float cross = vSpike * (exp(-abs(p.x) * 40.0) * pow(max(1.0 - abs(p.y), 0.0), 2.5)
                            + exp(-abs(p.y) * 40.0) * pow(max(1.0 - abs(p.x), 0.0), 2.5));
      vec3 spikes = vTint * cross * 0.9;
      if (d > 1.0) {
        if (cross < 0.004) discard;
        gl_FragColor = vec4(pow(spikes, vec3(2.2)), 1.0);
        return;
      }
      if (vGlow < 0.5) {
        // Plain star: a small dot with a soft edge and no halo, so it stays quiet in the background.
        gl_FragColor = vec4(pow(vColor * smoothstep(1.0, 0.4, d) + spikes, vec3(2.2)), 1.0);
        return;
      }
      float halo = pow(1.0 - d, 1.8);              // soft glow in the star colour
      float core = smoothstep(0.3, 0.0, d);        // small white hot centre
      // Additive blending: the colour is added as it is, so the brightness is set here. The colours are
      // written as screen colours, the pow turns them into linear light for the post-processing chain.
      gl_FragColor = vec4(pow(vColor * halo * 1.3 + vec3(core * 0.8) + spikes, vec3(2.2)), 1.0);
    }`,
});

const BACKGROUND_WHITENING = 0.65; // how far the quiet stars are pulled towards white, 0 keeps the colour, 1 is white

let stars = [];
let points;

function buildPoints() {
  const positions = new Float32Array(stars.length * 3);
  const colors = new Float32Array(stars.length * 3);
  const sizes = new Float32Array(stars.length);
  const glows = new Float32Array(stars.length);
  const truePositions = new Float32Array(stars.length * 3);
  const matches = new Float32Array(stars.length).fill(1);
  const absmags = new Float32Array(stars.length);
  const tmp = new THREE.Vector3();
  const color = new THREE.Color();

  stars.forEach((s, i) => {
    toMapPosition(s, tmp).toArray(positions, i * 3);
    truePositions.set([s.x, s.y, s.z], i * 3);
    // Luminosity in solar units L = R^2 (T / 5772 K)^4, then the absolute magnitude M = 4.74 - 2.5 log10 L. A star
    // without a radius or a temperature gets the values of the Sun, which is flagged in the data (rad_missing).
    const luminosity = (s.st_rad ?? 1) ** 2 * ((s.st_teff ?? 5772) / 5772) ** 4;
    absmags[i] = 4.74 - 2.5 * Math.log10(luminosity);
    color.set(s.color);
    // Only the hosts of habitable candidates glow, so they stand out from thousands of other stars.
    glows[i] = s.planets.some((p) => p.habitable) ? 1 : 0;
    if (!glows[i]) {
      // Most stars are red and orange dwarfs, which made the whole background orange. Real stars look
      // whitish to the eye, so the quiet ones keep only a third of their colour and are a bit dimmer.
      const m = Math.max(color.r, color.g, color.b);
      color.lerp(new THREE.Color(m, m, m), BACKGROUND_WHITENING);
    }
    color.toArray(colors, i * 3);
    // Square root keeps giant stars from hiding their neighbours.
    sizes[i] = 0.5 + 0.5 * Math.sqrt(Math.min(s.st_rad ?? DEFAULT_RADIUS, 25));
  });

  points = new THREE.Points(new THREE.BufferGeometry(), material);
  points.frustumCulled = false; // in the real scale the layer is a sky around the camera, its bounds change with the mode
  points.geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  points.geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  points.geometry.setAttribute("truePos", new THREE.BufferAttribute(truePositions, 3));
  points.geometry.setAttribute("match", new THREE.BufferAttribute(matches, 1));
  points.geometry.setAttribute("absmag", new THREE.BufferAttribute(absmags, 1));
  points.geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
  points.geometry.setAttribute("glow", new THREE.BufferAttribute(glows, 1));
  scene.add(points);
}

function updatePositions() {
  const attr = points.geometry.getAttribute("position");
  const tmp = new THREE.Vector3();
  stars.forEach((s, i) => {
    toMapPosition(s, tmp);
    attr.setXYZ(i, tmp.x, tmp.y, tmp.z);
  });
  attr.needsUpdate = true;
  if (measureA) drawMeasure();
  if (trip) drawTrip();
  syncSkyMode();
  if (gaia) placeGaiaLabels();
}

// Gaia layer: the stars closer than 326 light years from ESA Gaia DR3, made by src/build_gaia.py, without
// the hosts of the NASA planets (those are in the list above, with their glow). The file is only read when
// the user switches the layer on. Gaia data come under the ESA terms (CC BY-NC 3.0 IGO) and need the
// credit "ESA/Gaia/DPAC", which is shown with the switch and in the credits.
const gaiaMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uCamera: { value: new THREE.Vector3() }, // where the camera is, in real light years, updated every frame
    uMagRef: { value: 6 }, // the apparent magnitude that shows at about 60 % brightness, see updateGaiaCamera
    uGain: { value: 0.85 }, // how bright a fully lit star is drawn
    // The byte of the file stands for this range of absolute magnitudes (the two layers use different ones).
    uMagRange: { value: new THREE.Vector2(0, 1) },
    uWhiten: { value: 0 }, // how far the colour is pulled towards white
    uTint: { value: 1 }, // overall factor on the colour
    // Where a star is drawn: 0 the squeezed map, 1 the plain tenth, 2 a sky around the home star of the real
    // scale. This used to be worked out for every star on the processor and kept as a second list of positions.
    uMode: { value: 0 },
    uHome: { value: new THREE.Vector3() },
    uSky: { value: 1 },
  },
  vertexShader: `
    uniform vec3 uCamera;
    uniform float uMagRef;
    uniform float uGain;
    uniform vec2 uMagRange;
    uniform float uWhiten;
    uniform float uTint;
    uniform float uMode;
    uniform vec3 uHome;
    uniform float uSky;
    // The file as it is: "position" holds the real place in light years, the four bytes hold the colour and the
    // absolute magnitude. Nothing is unpacked on the processor any more, which is what keeps the memory small.
    attribute vec4 packed;
    varying vec3 vColor;
    varying float vSpike;
    varying float vRatio;
    void main() {
      vec3 truePos = position;
      float absmag = uMagRange.x + packed.w * (uMagRange.y - uMagRange.x);
      float peak = max(max(packed.r, packed.g), packed.b);
      vec3 color = mix(packed.rgb, vec3(peak), uWhiten) * uTint;
      // Real brightness: the apparent magnitude m = M + 5 log10(d / 10 pc) shows how bright the star looks
      // from the camera. The light drops with the square of the distance, so stars fade when we fly away
      // and the truly bright ones (Sirius, Alpha Centauri) stand out from the many faint red dwarfs.
      float dpc = max(length(truePos - uCamera), 0.3) / 3.2616;
      float m = absmag + 5.0 * log(dpc) / log(10.0) - 5.0;
      float flux = pow(10.0, -0.4 * (m - uMagRef));
      float b = 1.0 - exp(-flux);                // soft limit, so nothing burns out to a white blob
      vColor = color * b * uGain;
      // The size depends on the brightness only: a faint star is a fine dot, a bright one a few pixels.
      // (It grew with the distance first and was a big soft disc up close.)
      float body = 1.6 + 3.2 * b;
      // Diffraction spikes on the brightest stars, see the star layer above.
      vSpike = smoothstep(uMagRef - 1.5, uMagRef - 5.0, m);
      float sprite = mix(body, max(body, 40.0), vSpike);
      vRatio = body / sprite;
      gl_PointSize = sprite;
      vec3 drawn;
      if (uMode > 1.5) {
        // Real scale: the stars are a sky around the home star, directions only.
        vec3 d = truePos - uHome;
        d *= uSky / max(length(d), 1e-6);
        drawn = vec3(d.x, d.z, -d.y);
      } else {
        float r = length(truePos);
        float k = uMode < 0.5 ? (r > 0.0 ? sqrt(r) / r : 0.0) : 0.1;
        drawn = vec3(truePos.x * k, truePos.z * k, -truePos.y * k); // the data has z as north, three.js has y up
      }
      gl_Position = projectionMatrix * modelViewMatrix * vec4(drawn, 1.0);
    }`,
  fragmentShader: `
    varying vec3 vColor;
    varying float vSpike;
    varying float vRatio;
    void main() {
      vec2 p = (gl_PointCoord - 0.5) * 2.0;
      float d = length(p) / vRatio;
      float cross = vSpike * (exp(-abs(p.x) * 40.0) * pow(max(1.0 - abs(p.y), 0.0), 2.5)
                            + exp(-abs(p.y) * 40.0) * pow(max(1.0 - abs(p.x), 0.0), 2.5));
      if (d > 1.0 && cross < 0.004) discard;
      vec3 spikes = mix(vColor, vec3(1.0), 0.45) * cross * 0.9;
      gl_FragColor = vec4(pow(vColor * smoothstep(1.0, 0.3, min(d, 1.0)) * step(d, 1.0) + spikes, vec3(2.2)), 1.0); // screen colours to linear light
    }`,
});
// Faintest magnitude that shows up clearly when the camera sits at the Sun. 6 is the naked eye and was too
// sparse, 12 (a telescope) was a mass of dots, 8.5 is in between.
const GAIA_MAG_BASE = 8.5;
const GAIA_MAG_MIN = -2; // absolute magnitudes stored in one byte, same range as MAG_MIN and MAG_MAX in src/build_gaia.py
const GAIA_MAG_MAX = 18;
gaiaMaterial.uniforms.uMagRange.value.set(GAIA_MAG_MIN, GAIA_MAG_MAX);
gaiaMaterial.uniforms.uWhiten.value = BACKGROUND_WHITENING;
gaiaMaterial.uniforms.uTint.value = 0.9; // the near layer is a touch quieter than the deep one
// A layer that has just loaded comes in softly (2 s) instead of appearing in one frame: the brightness of its stars runs up to its own value.
function fadeIn(material) {
  const target = material.uniforms.uGain.value;
  const from = performance.now();
  const step = () => {
    const u = Math.min(1, (performance.now() - from) / 2000);
    material.uniforms.uGain.value = target * u;
    if (u < 1) requestAnimationFrame(step);
  };
  step();
}
gaiaMaterial.uniforms.uSky.value = SKY_RADIUS;
let gaia = null; // { points, xyz } once the file has been read

// The camera in real light years, so the shader can work out how far each star is. The map is squeezed
// (a distance r is drawn as the square root of r) or divided by ten, this undoes it.
const gaiaCameraTmp = new THREE.Vector3();
function updateCameraReal() {
  const m = camera.position;
  const s = compressed ? m.length() : 10; // compressed: the real distance is the drawn distance squared
  gaiaCameraTmp.set(m.x * s, -m.z * s, m.y * s); // back from the three.js axes to the data axes
  if (realScale) gaiaCameraTmp.set(realHome?.x ?? 0, realHome?.y ?? 0, realHome?.z ?? 0); // the camera is at the home star, the others are far away
  material.uniforms.uCamera.value.copy(gaiaCameraTmp); // the stars of the NASA list use it for their brightness too
  // The hosts reach out to 28,000 light years, so their exposure starts higher than the Gaia layer's and also
  // opens up with the distance from the Sun, otherwise the far ones would vanish on the overview.
  material.uniforms.uMagRef.value = Math.min(19, 13.5 + 2.2 * Math.log10(1 + gaiaCameraTmp.length() / 3));
  gaiaMaterial.uniforms.uCamera.value.copy(gaiaCameraTmp);
  if (deepMaterial) {
    deepMaterial.uniforms.uCamera.value.copy(gaiaCameraTmp);
    deepMaterial.uniforms.uMagRef.value = Math.min(10.5, 8 + 0.8 * Math.log10(1 + gaiaCameraTmp.length() / 3));
  }
  // The "exposure". Seen from the Sun the layer shows what the eye would see, stars to about magnitude 6,
  // which are some thousands. A telescope view (magnitude 12) would be a mass of dots. When we fly out the
  // sky is seen from far away, where almost nothing would be visible at all, so the limit moves up with the
  // distance from the Sun, otherwise the layer would simply vanish on the overview.
  gaiaMaterial.uniforms.uMagRef.value = Math.min(12, GAIA_MAG_BASE + 2.2 * Math.log10(1 + gaiaCameraTmp.length() / 3));
}

// The few stars of the Gaia layer that have a proper name, from src/build_gaia.py. They are read at the start,
// because the list of named stars in the panel needs them before the layer is switched on.
const GAIA_NAMES = await (await fetch("data/gaia_names.json")).json();

async function loadGaia() {
  const response = await fetch("data/gaia_stars.bin");
  if (!response.ok) throw new Error(`Gaia file: ${response.status}`);
  const buffer = await response.arrayBuffer();
  const count = buffer.byteLength / 16; // 12 bytes of position, then 4 bytes of colour and brightness
  // The file is handed to the graphics card as it is: twelve bytes of position, four of colour and brightness.
  // Both views point into the same buffer, so a star costs the sixteen bytes it has in the file and nothing more.
  const xyz = new Float32Array(buffer, 0, count * 3);
  const bytes = new Uint8Array(buffer, count * 12, count * 4);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(xyz, 3)); // real light years, the shader squeezes them
  geometry.setAttribute("packed", new THREE.BufferAttribute(bytes, 4, true)); // colour and magnitude, 0 to 1
  const layer = new THREE.Points(geometry, gaiaMaterial);
  layer.frustumCulled = false; // the bounding box is not computed, and the layer surrounds the Sun anyway
  scene.add(layer);
  // Labels of the few stars with a proper name (SIMBAD, see build_gaia.py), shown and hidden with the layer.
  const labels = GAIA_NAMES.map((s) => {
    const sprite = labelSprite(s.name, 192);
    sprite.userData.gaiaStar = s; // declutterLabels shows it only close to the star or on the overview
    scene.add(sprite);
    return { sprite, star: s };
  });
  gaia = { points: layer, xyz, bytes, count, labels };
  syncSkyMode();
  placeGaiaLabels();
}

// The stars themselves are placed by the shader. The handful of name labels are ordinary sprites and still need
// a place in the scene.
function placeGaiaLabels() {
  for (const { sprite, star } of gaia.labels) toMapPosition(star, sprite.position);
}

// Which of the three ways of placing a star the layers use, and where the home star of the real scale is.
function syncSkyMode() {
  const mode = realScale ? 2 : compressed ? 0 : 1;
  for (const material of [gaiaMaterial, deepMaterial]) {
    material.uniforms.uMode.value = mode;
    material.uniforms.uHome.value.set(realHome?.x ?? 0, realHome?.y ?? 0, realHome?.z ?? 0);
  }
}

function setGaiaVisible(visible) {
  gaia.points.visible = visible;
  for (const { sprite } of gaia.labels) sprite.visible = visible;
}

let gaiaOn = false;
const gaiaButton = document.getElementById("gaia");
function showGaiaState(state = gaiaOn ? "on" : "off") {
  const t = UI[lang];
  gaiaButton.textContent = { on: t.gaiaOn, off: t.gaiaOff, loading: t.gaiaLoading, failed: t.gaiaFailed }[state];
  gaiaButton.setAttribute("aria-pressed", String(gaiaOn));
  const note = document.getElementById("gaia-note");
  note.hidden = !(gaiaOn && gaia);
  if (gaia) note.textContent = t.gaiaNote(gaia.count.toLocaleString(lang));
  updateCount(); // the headline says how many stars are in the sky, that changes with this switch
}
gaiaButton.addEventListener("click", async (event) => {
  if (event.isTrusted) track("gaia-toggle"); // a click of the visitor, not the automatic switching on after the first flight
  if (gaiaOn) {
    gaiaOn = false;
    if (gaia) setGaiaVisible(false);
    return showGaiaState();
  }
  gaiaOn = true;
  try {
    if (!gaia) {
      showGaiaState("loading");
      await loadGaia();
      fadeIn(gaiaMaterial);
      fadeRingIn(); // the ring of the chosen planet comes in with the stars
    }
    setGaiaVisible(true);
    showGaiaState();
  } catch (error) {
    console.error(error);
    gaiaOn = false;
    showGaiaState("failed");
  }
});

// Star surface without any image file. The pattern is computed in the shader from 3D noise at
// the point on the sphere, so there is no seam and it stays sharp however close we get. It has
// no time input, so it never changes: a fixed look that is the same on every visit.
// Three layers: granules (a cell pattern with bright middles and dark lanes), large soft
// mottling, and a few dark spots. Edges are darker than the middle (limb darkening), which is
// what makes a flat disc look like a ball of gas.
const STAR_VERTEX = `
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;

// Noise helpers shared by the star surface and its corona.
const NOISE_GLSL = `
  // A hash must not treat x, y and z alike. The first version used a product and a sum of the three
  // components, which gives the same value when two axes are swapped: every pattern was then
  // mirrored across a diagonal plane, on every planet and star. This one (after Dave Hoskins)
  // mixes the axes in different ways, which removes the mirror.
  float hash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  // A shift that differs in all three axes. A shift of (s, s, s) would keep any leftover symmetry.
  vec3 seedOffset(float s) {
    return vec3(s, s * 1.7 + 3.1, s * 0.6 + 7.9);
  }
  // A few fixed random numbers per planet, from its seed: 0 to 1, different for every k.
  float rnd(float s, float k) {
    return fract(sin((s + k) * 12.9898) * 43758.5453);
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }
  // Distance to the nearest of many random points: small near a cell middle, large on the borders.
  float cells(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    float d = 1.0;
    for (int x = -1; x <= 1; x++)
      for (int y = -1; y <= 1; y++)
        for (int z = -1; z <= 1; z++) {
          vec3 g = vec3(float(x), float(y), float(z));
          vec3 o = vec3(hash(i + g), hash(i + g + 7.1), hash(i + g + 13.3));
          vec3 r = g + o - f;
          d = min(d, dot(r, r));
        }
    return sqrt(d);
  }`;

// Hyperspace: soft, uneven clouds of mist in two layers, with dark lanes of dust, that rush past while the ship flies through it, in both views. A tunnel seen along the direction
// of flight: the clouds come out of the point we fly towards and grow towards the edges; the middle stays clear, so the target can be seen.
// Faint and coloured, laid over the picture. Invented like the hyperspace itself (the planner says so). Fades in and out with the jump,
// see stepNebula; switched off when it is not needed, then it costs nothing.
const nebulaPass = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    uStrength: { value: 0 },
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uObj: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 0, 0)) },
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uStrength;
    uniform float uTime;
    uniform float uAspect;
    uniform vec2 uCenter;
    uniform vec4 uObj[12]; // the near objects: angle, progress (0 to 1), size, brightness (0 = none)
    varying vec2 vUv;
    ${NOISE_GLSL}
    void main() {
      vec3 base = texture2D(tDiffuse, vUv).rgb;
      vec2 p = (vUv - uCenter) * vec2(uAspect, 1.0);
      float r = length(p);
      float a = atan(p.y, p.x);
      // depth along the tunnel: far away in the middle, near at the edge; it runs with the time, so the clouds come towards us
      float depth = 0.45 / max(r, 0.03);
      float clear = smoothstep(0.04, 0.3, r); // the middle stays clear
      // two layers of mist: large slow clouds, and finer faster ones in front of them, each with its own colours
      vec3 q1 = vec3(cos(a) * 1.3, sin(a) * 1.3, depth * 0.6 + uTime * 0.55);
      vec3 q2 = vec3(cos(a) * 2.4, sin(a) * 2.4, depth * 1.1 + uTime * 0.95 + 20.0);
      float c1 = smoothstep(0.36, 0.76, fbm(q1));
      float c2 = smoothstep(0.44, 0.82, fbm(q2)) * 0.75;
      vec3 colA = mix(vec3(0.2, 0.35, 0.95), vec3(0.75, 0.3, 0.85), smoothstep(0.3, 0.7, fbm(q1 * 0.4 + 11.0)));
      vec3 colB = mix(vec3(0.15, 0.75, 0.8), vec3(0.95, 0.45, 0.55), smoothstep(0.35, 0.65, fbm(q2 * 0.5 + 5.0)));
      // dark lanes of dust between them, which dim the picture a little
      float dust = smoothstep(0.55, 0.85, fbm(q2 * 0.7 + 31.0)) * clear * uStrength;
      vec3 mist = (colA * c1 + colB * c2) * clear * uStrength * 0.38;
      // a few near objects that pass close by: they come out of the middle, grow and speed up as they come near, with a tail of motion blur
      // behind them (towards the middle), and leave the picture at the edge
      vec3 near = vec3(0.0);
      for (int i = 0; i < 12; i++) {
        vec4 o = uObj[i];
        if (o.w <= 0.0) continue;
        float ro = 0.03 * exp(o.y * 3.2);          // the distance from the middle grows faster and faster
        float da = mod(a - o.x + 3.14159265, 6.2831853) - 3.14159265;
        float side = r * da;                        // across the path
        float along = r - ro;                       // along the path: the head at 0, the tail behind it
        float tail = 0.03 + 0.15 * ro;              // the faster, the longer the blur
        float width = o.z * (0.002 + 0.008 * ro);   // and the nearer, the bigger; they pass far off, not close by
        float blur = exp(-pow(side / width, 2.0)) * smoothstep(-tail, 0.0, along) * (1.0 - smoothstep(0.0, width, along)) * 0.7;
        float head = exp(-(side * side + along * along) / (width * width)) * 1.1; // the object itself, a bright round body
        float fade = smoothstep(0.0, 0.15, o.y) * (1.0 - smoothstep(0.8, 1.0, o.y));
        near += mix(vec3(0.7, 0.85, 1.0), vec3(1.0, 0.8, 0.6), fract(o.x * 3.7)) * (blur + head) * fade * o.w;
      }
      gl_FragColor = vec4(base * (1.0 - 0.35 * dust) + mist + near * uStrength, 1.0);
    }`,
});
nebulaPass.enabled = false;
composer.insertPass(nebulaPass, composer.passes.indexOf(bloomPass));

// The pull of Sagittarius A* (see showSgrA): the picture turns slowly round the point where it is and is drawn a little towards it. A picture effect for the feeling, not physics: from 27,000 light years the black hole pulls on nothing we could see.
const pullPass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uStrength: { value: 0 }, uAspect: { value: 1 }, uCenter: { value: new THREE.Vector2(0.5, 0.5) } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uStrength;
    uniform float uAspect;
    uniform vec2 uCenter;
    varying vec2 vUv;
    void main() {
      vec2 p = (vUv - uCenter) * vec2(uAspect, 1.0);
      float r = length(p);
      float turn = uStrength * 0.55 * exp(-r / 0.2);      // turns most near the point
      float pull = 1.0 + uStrength * 0.12 * exp(-r / 0.3); // reads from further out: the picture seems to flow in
      vec2 q = vec2(cos(turn) * p.x - sin(turn) * p.y, sin(turn) * p.x + cos(turn) * p.y) * pull;
      vec3 col = texture2D(tDiffuse, uCenter + q / vec2(uAspect, 1.0)).rgb;
      gl_FragColor = vec4(col, 1.0);
    }`,
});
pullPass.enabled = false;
composer.insertPass(pullPass, composer.passes.indexOf(bloomPass));

// The surface is a "heat" value from 0 to 1 that is turned into colour with a ramp from the
// star colour: dark and deep, the star colour itself, then nearly white for the hottest parts.
// That is how false colour images of the Sun look. Heat comes from granules, soft mottling,
// bright active regions with thin streaks inside them, and a few cool dark spots. The noise is
// warped by itself first, which bends the patterns into filaments instead of round blobs.
// The Milky Way behind everything. It is the panorama by ESO/S. Brunier (CC BY 4.0), a photo of the whole
// sky in galactic coordinates (the Galactic centre in the middle, longitude growing to the left, latitude
// from -90 to +90 degrees from bottom to top), shrunk to 4096 x 2048. The shader turns the viewing
// direction into galactic longitude and latitude and reads the photo there. Until the photo is there, or
// if it cannot be loaded, the shader paints a Milky Way of its own instead, which is an illustration: only
// the position of its band and of its centre are real (the standard J2000 rotation), dust lanes, clouds,
// colours and specks are invented. The sphere follows the camera, so it never comes closer.
const MILKY_WAY_FRAGMENT = `
  uniform sampler2D uPhoto;
  uniform float uPhotoMix;   // 0 while there is no photo, 1 when it has loaded
  uniform float uNebula;     // strength of the painted colour clouds
  varying vec3 vDir;
  ${NOISE_GLSL}
  void main() {
    vec3 d = normalize(vDir);
    vec3 e = vec3(d.x, -d.z, d.y); // from the three.js axes back to the data axes (equatorial)
    // Equatorial to galactic (the standard J2000 rotation).
    vec3 g = vec3(
      -0.0548755604 * e.x - 0.8734370902 * e.y - 0.4838350155 * e.z,
       0.4941094279 * e.x - 0.4448296300 * e.y + 0.7469822445 * e.z,
      -0.8676661490 * e.x - 0.1980763734 * e.y + 0.4559837762 * e.z);
    float lon = atan(g.y, g.x);   // 0 towards the Galactic centre
    float lat = asin(clamp(g.z, -1.0, 1.0));
    float away = lon * lon;       // grows towards the direction away from the centre

    // The disc: a band that is brightest and thickest towards the centre, patchy.
    float cloudy = 0.7 + 0.6 * fbm(d * 4.0 + 3.0);
    float disc = exp(-pow(lat / 0.15, 2.0)) * (0.3 + 0.7 * exp(-away / 1.8)) * cloudy * 0.8;
    float core = exp(-pow(lat / 0.05, 2.0)) * 0.4 * exp(-away / 1.0);
    float bulge = 0.7 * exp(-away / 0.08 - (lat * lat) / 0.03);
    float light = disc + core + bulge;

    // Dark lanes of dust, close to the plane and mostly towards the centre.
    float lanes = smoothstep(0.5, 0.72, fbm(vec3(g.x * 5.0, g.y * 5.0, g.z * 15.0) + 11.0));
    float dust = lanes * exp(-pow((lat - 0.02) / 0.07, 2.0)) * (0.4 + 0.6 * exp(-away / 3.0));
    light *= 1.0 - 0.85 * dust;

    // Warm light near the centre, bluer further out, the dust makes it redder.
    vec3 warm = vec3(1.0, 0.78, 0.52);
    vec3 cool = vec3(0.62, 0.72, 1.0);
    vec3 col = mix(cool, warm, 0.1 + 0.8 * exp(-away / 0.9)) * light * 0.9;
    col *= mix(vec3(1.0), vec3(1.0, 0.82, 0.62), dust);

    // Fine specks of unresolved stars, more of them in the band.
    float density = 0.2 + 0.8 * clamp(light * 1.4, 0.0, 1.0);
    float specks = smoothstep(0.84, 0.97, noise(d * 300.0 + 5.0)) + smoothstep(0.86, 0.98, noise(d * 620.0 + 9.0)) * 0.7;
    col += vec3(0.9, 0.93, 1.0) * specks * density * 0.45;

    col += vec3(0.004, 0.005, 0.008); // the sky is not quite black
    vec3 painted = pow(max(col, vec3(0.0)), vec3(2.2)); // authored as screen colours, see PLANET_FRAGMENT

    // The photo. The texture is read as sRGB, so the value is already in linear light. It is brightened a
    // little (the factor is also named in the README).
    vec2 uv = vec2(0.5 - lon / 6.2831853, 0.5 + lat / 3.1415927);
    vec3 photo = texture2D(uPhoto, uv).rgb * 1.1;

    // Clouds of colour like in pictures of nebulae, painted, very faint, close to the plane of the Galaxy. They
    // are an illustration and not real objects, uNebula = 0 switches them off.
    float cloudA = fbm(d * 2.2 + 7.0);
    float cloudB = fbm(d * 4.0 + 19.0);
    vec3 cloudColour = mix(vec3(0.55, 0.2, 0.45), vec3(0.15, 0.25, 0.65), smoothstep(0.35, 0.65, cloudB));
    float cloudMask = smoothstep(0.5, 0.78, cloudA) * exp(-pow(lat / 0.55, 2.0));
    vec3 nebula = pow(cloudColour, vec3(2.2)) * cloudMask * uNebula;

    gl_FragColor = vec4(mix(painted, photo, uPhotoMix) + nebula, 1.0);
    #include <colorspace_fragment>
  }`;
// Big pictures that the first view does not need (Mercury, Mars, Jupiter and the photo of the Milky Way, 7 MB together) load after the first
// flight, one after the other. Until then a plain colour stands in for them (a picture of one point). Loaded in the middle of the flight, a picture
// makes the flight stop for a moment, and the visitor waited for all of them before the map opened. ready(texture, upload) sets the picture up,
// calls upload() (it goes to the graphics card now, not at the next frame) and puts it in place of the colour.
// a phone gets half the width of the largest maps: as sharp on its screen, and a few megabytes less to load
const PHONE_PICTURES = { "textures/mercury.jpg": "textures/mercury_2k.jpg", "textures/mars.jpg": "textures/mars_2k.jpg", "textures/europa.jpg": "textures/europa_2k.jpg" };
const lateQueue = [];
let lateOpen = false;
let latePumping = false;
function lateTexture(file, ready, colour = 0x000000) {
  const placeholder = new THREE.DataTexture(new Uint8Array([(colour >> 16) & 255, (colour >> 8) & 255, colour & 255, 255]), 1, 1);
  placeholder.colorSpace = THREE.SRGBColorSpace;
  placeholder.needsUpdate = true;
  lateQueue.push({ file, ready });
  if (lateOpen) pumpLate();
  return placeholder;
}
function pumpLate() {
  if (latePumping) return;
  // (not while a scene of the film covers the map: a large picture put on the card then stops the film for a moment)
  if (document.querySelector(".st-scene, .bb-film")) return void setTimeout(pumpLate, 1500);
  const item = lateQueue.shift();
  if (!item) return;
  latePumping = true;
  const next = () => {
    latePumping = false;
    setTimeout(pumpLate, 350); // the next one only after this one is on the graphics card
  };
  new THREE.TextureLoader().load(
    (window.matchMedia("(max-width: 640px)").matches && PHONE_PICTURES[item.file]) || item.file,
    (texture) => {
      item.ready(texture, () => renderer.initTexture(texture));
      next();
    },
    undefined,
    next
  );
}
function openLateLoads() {
  lateOpen = true;
  pumpLate();
}
const milkyWayPhoto = lateTexture("textures/milkyway.jpg", (texture, upload) => {
  texture.colorSpace = THREE.SRGBColorSpace;
  // No mipmaps: the seam of the photo (longitude 180 degrees) would show as a line, and the photo is about
  // as fine as the screen, so it needs none.
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  upload();
  milkyWay.material.uniforms.uPhoto.value = texture;
  // The photo comes in softly over the painted sky that stands in until it is loaded (1.5 s), not with a jump.
  const from = performance.now();
  const fade = () => {
    const u = Math.min(1, (performance.now() - from) / 1500);
    milkyWay.material.uniforms.uPhotoMix.value = u;
    if (u < 1) requestAnimationFrame(fade);
  };
  fade();
});
const milkyWay = new THREE.Mesh(
  new THREE.SphereGeometry(50000, 48, 32),
  new THREE.ShaderMaterial({
    uniforms: { uPhoto: { value: milkyWayPhoto }, uPhotoMix: { value: 0 }, uNebula: { value: 0.4 } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: MILKY_WAY_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
  })
);
milkyWay.renderOrder = -100; // before everything else
let skyWanted = true; // the setting "Background"
let skyHidden = false; // by the dark veil of a picture (skyVeil)
let skyReady = false; // its shader is translated (see compileAsync near animate())
milkyWay.visible = false;
milkyWay.frustumCulled = false;
scene.add(milkyWay);

const STAR_FRAGMENT = `
  uniform vec3 uColor;
  uniform float uSeed;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;
  ${NOISE_GLSL}

  void main() {
    vec3 p = normalize(vPos) + seedOffset(uSeed);
    vec3 warp =vec3(fbm(p * 2.0), fbm(p * 2.0 + 11.3), fbm(p * 2.0 + 23.7));
    vec3 q = p + 0.4 * (warp - 0.5);

    float granule = 1.0 - smoothstep(0.0, 0.85, cells(q * 13.0));
    float fine = fbm(q * 40.0);
    float mottle = fbm(q * 4.0);
    float region = smoothstep(0.5, 0.78, fbm(q * 2.6 + 3.0));          // large bright areas
    float ridge = pow(1.0 - abs(2.0 * fbm(q * 9.0 + 19.0) - 1.0), 6.0); // thin bright streaks
    float spots = smoothstep(0.6, 0.7, fbm(p * 2.0 + 5.0));

    float heat = 0.34 + 0.22 * granule + 0.2 * fine + 0.3 * (mottle - 0.5) + 0.6 * region * (0.55 + 0.9 * ridge);
    heat *= 1.0 - 0.55 * spots;

    float mu = clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
    heat *= 0.72 + 0.28 * pow(mu, 0.5); // a mild darkening towards the edge

    vec3 deep = uColor * 0.3;
    vec3 mid = uColor * 1.1;
    vec3 hot = mix(uColor, vec3(1.0), 0.8);
    vec3 color = heat < 0.5 ? mix(deep, mid, heat / 0.5) : mix(mid, hot, clamp((heat - 0.5) / 0.5, 0.0, 1.0));
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }`;

// The corona is a larger sphere drawn from the inside (back faces), so only the ring that
// sticks out around the star disc is visible. Its brightness falls off with the distance
// from the star and varies around it, which gives uneven streamers instead of a smooth halo.
const CORONA_RATIO = 2.2; // corona radius in star radii
const CORONA_FRAGMENT = `
  uniform vec3 uColor;
  uniform float uSeed;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;
  ${NOISE_GLSL}

  void main() {
    float mu = abs(dot(normalize(vNormal), normalize(vView)));
    float b = sqrt(max(0.0, 1.0 - mu * mu)) * ${CORONA_RATIO.toFixed(2)}; // distance from the middle, in star radii
    if (b < 1.0) discard;                                                // the star itself covers this part
    float falloff = exp(-(b - 1.0) * 4.5);
    vec3 dir = normalize(vPos) + seedOffset(uSeed);
    float streamers = 0.45 + 1.1 * fbm(dir * 3.5) + 0.5 * fbm(dir * 9.0);
    float edge = 1.0 - smoothstep(${(CORONA_RATIO * 0.7).toFixed(2)}, ${CORONA_RATIO.toFixed(2)}, b); // no hard cut at the sphere edge
    float a = falloff * streamers * edge;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.1) * a * 0.5, 1.0);
    #include <colorspace_fragment>
  }`;

// Every star gets its own pattern, taken from its name, so two stars do not look like copies.
function seedFrom(text) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return h / 10;
}

let glowMap = null;
function glowTexture() {
  if (glowMap) return glowMap;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.2, "rgba(255,255,255,0.55)");
  gradient.addColorStop(0.5, "rgba(255,255,255,0.14)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gradient;
  g.fillRect(0, 0, 128, 128);
  glowMap = new THREE.CanvasTexture(c);
  return glowMap;
}

const starMaterial = (color, name) =>
  new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uSeed: { value: seedFrom(name) } },
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
  });

// A star: the textured ball with its corona as a child, so both always move and scale together.
function starBody(color, name, radius) {
  const star = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 48), starMaterial(color, name));
  const corona = new THREE.Mesh(
    new THREE.SphereGeometry(radius * CORONA_RATIO, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uSeed: { value: seedFrom(name) + 3 } },
      vertexShader: STAR_VERTEX,
      fragmentShader: CORONA_FRAGMENT,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  star.add(corona);
  star.userData.corona = corona;
  corona.userData.radius = radius * CORONA_RATIO;
  return star;
}

// The corona is a sphere seen from the inside, so it only makes sense from outside. A camera
// that sits within it (a close-up of Mercury is 0.16 units from the Sun, the corona reaches 0.18)
// would see its inner wall everywhere, a yellow veil with a hard edge. Inside it is switched off.
const coronaTmp = new THREE.Vector3();
function updateCorona(star) {
  const corona = star?.userData.corona;
  if (!corona) return;
  corona.visible = camera.position.distanceTo(star.getWorldPosition(coronaTmp)) > corona.userData.radius * 1.02;
}

// A glow around a star: a bright inner halo and a wide faint one. Both scale with the scene,
// so they grow when we fly closer.
// The glow is a flat square that always faces the camera. A plain sprite sits at the depth of its
// star, and a planet close to the star (Mercury) is cut by that square: the half behind it got
// covered by a hard edged yellow haze. These squares are pushed to the very back instead, so
// everything solid is drawn in front of them and the glow only shows against empty sky.
const GLOW_VERTEX = `
  uniform float uSize;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mv.xy += position.xy * uSize;
    gl_Position = projectionMatrix * mv;
    gl_Position.z = gl_Position.w * 0.9999;
  }`;
const GLOW_FRAGMENT = `
  uniform sampler2D uMap;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    gl_FragColor = vec4(uColor, texture2D(uMap, vUv).a * uOpacity);
    #include <colorspace_fragment>
  }`;
function starGlow(color, size) {
  const layer = (scale, opacity) => {
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: glowTexture() },
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: opacity },
          uSize: { value: size * scale },
        },
        vertexShader: GLOW_VERTEX,
        fragmentShader: GLOW_FRAGMENT,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      })
    );
    glow.frustumCulled = false; // the shader moves the square, the bounds of the plane would be wrong
    return glow;
  };
  const group = new THREE.Group();
  group.add(layer(1, 0.5), layer(2.4, 0.18));
  return group;
}

// The Sun is the origin of the map and gets its own marker.
const SUN_RADIUS = 0.08; // map units
const SUN_COLOR = 0xffd166;
const sun = starBody(SUN_COLOR, "Sun", SUN_RADIUS);
let sunReady = false; // its shader is translated (see compileAsync near animate()); until then it is not drawn
scene.add(sun);

// Streamers of the corona: soft rays that fan out from the Sun, drawn on a flat sheet that always faces the
// camera. They flicker slowly. The rays are an illustration of the look of the corona, not data. The sheet is
// hidden when the camera is inside the corona, where it would only be a veil.
function makeStarRays(color, size) {
const rays = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv - 0.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      ${NOISE_GLSL}
      void main() {
        float r = length(vUv) * 2.0;
        if (r > 1.0) discard;
        float a = atan(vUv.y, vUv.x);
        vec2 dir = vec2(cos(a), sin(a));
        // The noise is read on a circle, so the rays close up all the way round.
        float rays = noise(vec3(dir * 3.0, uTime * 0.04)) * 0.6 + noise(vec3(dir * 8.0 + 4.0, uTime * 0.07)) * 0.4;
        rays = pow(smoothstep(0.35, 0.85, rays), 1.6);
        float fall = pow(1.0 - r, 2.2) * smoothstep(0.05, 0.16, r);
        // The colour of the star, a little lighter near the star and warmer further out (uColor is already linear).
        vec3 col = mix(mix(uColor, vec3(1.0), 0.3), uColor * vec3(1.0, 0.8, 0.65), r);
        gl_FragColor = vec4(col, rays * fall * 0.55);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
);
rays.scale.setScalar(size);
return rays;
}
const sunRays = makeStarRays(SUN_COLOR, SUN_RADIUS * 16);
scene.add(sunRays);
const sunGlow = starGlow(SUN_COLOR, SUN_RADIUS * 7);
scene.add(sunGlow);

// Sizes inside a system view: the star has a fixed size, a planet has its real size
// relative to its star (the Sun is about 109 Earth radii wide). That would make most planets
// invisible, so no planet is drawn smaller than a few pixels at the default view distance.
const EARTH_RADII_PER_SUN = 109.1;
const MIN_PLANET_PER_VIEW_DISTANCE = 0.009; // a planet without a known radius is drawn this big (relative to the view)

// One rule for the size of every body in the explanation mode, stars and planets alike, the Sun included: the drawn radius is the
// square root of the real radius, scaled so that the Sun is SUN_RADIUS. A planet is therefore drawn against its own star exactly as
// Jupiter is drawn against the Sun (about a third of it), in every system, and two bodies drawn the same size really are about the
// same size. Everything below Earth size lands on the same smallest size, otherwise it would be a single pixel. (Until November 2026
// the host stars had a scale of their own, about half as big and held below 0.09, so that a giant planet came out nearly as big as
// its star.)
const PLANET_DRAW = SUN_RADIUS / Math.sqrt(EARTH_RADII_PER_SUN); // the drawn radius of a body of one Earth radius, about 0.0077
const PLANET_DRAW_MIN = 0.008; // nothing is drawn smaller, Mercury, Venus, Earth and Mars land here
const drawnPlanetRadius = (earthRadii) => Math.max(PLANET_DRAW_MIN, PLANET_DRAW * Math.sqrt(earthRadii || 0));
const drawnStarRadius = (solarRadii) => SUN_RADIUS * Math.sqrt(solarRadii || 1);

// Our own solar system. The map is in light years, where all of it (Neptune is 0.0005 ly out)
// would be a single point, so this is a separate display that is only drawn up close.
// Orbit radii use the same square root idea as the star map so Neptune stays inside the
// distance to the nearest star. Distances are not to scale, sizes are, up to the minimum above.
// Values: mean orbit radius (AU), orbital period (years), radius (Earth radii).
const PLANETS = [
  // Mercury: the MESSENGER colour mosaic (MD3, NASA/JHU APL/Carnegie Institution, USGS). Its colours are
  // enhanced: three filters at 1000, 750 and 430 nanometres put on red, green and blue. The panel says so.
  { name: "Mercury", au: 0.387, years: 0.241, radius: 0.383, color: 0xb5a8a0, texture: "textures/mercury.jpg", bump: 10, noteKey: "mercuryNote" },
  // Venus, Saturn, Uranus and Neptune have no usable map, they are painted by the program (see SOLAR_LOOK_FRAGMENT).
  { name: "Venus", au: 0.723, years: 0.615, radius: 0.949, color: 0xe8c98a, look: 0, noteKey: "paintedNote" },
  // Only Earth has a texture. For the other planets and for every exoplanet a picture would be invented.
  {
    name: "Earth",
    au: 1.0,
    years: 1.0,
    radius: 1.0,
    color: 0x4da3ff,
    earth: true, // drawn with the NASA maps, see earthMaterial
    // The Moon (moons.js): its 27.3 day orbit and its size are real. Its distance is not: in reality it is about 60 Earth radii away,
    // which would leave the picture, so the explanation mode draws it at 2.6 (the real scale at 60.3).
    moons: MOONS.Earth,
  },
  // Mars: the Viking Orbiter global colour mosaic (NASA/JPL/USGS), shrunk to 4096 x 2048. Its green is
  // not a measurement, it was made up from the red and violet pictures, so the colour is close to
  // what the eye would see and not exact.
  { name: "Mars", au: 1.524, years: 1.881, radius: 0.532, color: 0xd1603d, texture: "textures/mars.jpg", bump: 8 },
  // Jupiter: Cassini's global map of December 2000 (NASA/JPL/Space Science Institute). The clouds
  // of a gas giant change, so it shows Jupiter as it looked then.
  // Its four large moons (moons.js): real sizes and periods, the distances squeezed in the explanation mode and real in the real scale.
  { name: "Jupiter", au: 5.203, years: 11.86, radius: 10.97, color: 0xd9b38c, texture: "textures/jupiter.jpg", flatten: 0.935, moons: MOONS.Jupiter },
  { name: "Saturn", au: 9.537, years: 29.46, radius: 9.14, color: 0xe6d3a3, rings: true, flatten: 0.902, look: 1, noteKey: "paintedNote" },
  { name: "Uranus", au: 19.19, years: 84.01, radius: 3.98, color: 0x9fe3e8, flatten: 0.977, rings: "uranus", look: 2, noteKey: "paintedNote" },
  { name: "Neptune", au: 30.07, years: 164.8, radius: 3.86, color: 0x4b70dd, flatten: 0.983, rings: "neptune", look: 3, noteKey: "paintedNote" },
];
// The dwarf planets Ceres and Pluto. Their orbits are the elements of JPL's Small-Body Database (src/fetch_jpl.py --dwarfs, ORBITS.dwarfs),
// as for the comets. Sizes and years: Ceres 939.4 km across (Small-Body Database) and 4.6 years (NASA, Ceres facts), Pluto 1,188 km in
// radius and 247.94 years (NASA Pluto Fact Sheet); au is the mean distance shown in the menu. Their maps are grey global mosaics of the
// USGS (src/build_dwarf_textures.py); where no spacecraft took pictures the map is filled with grey, the note says so. They are not
// planets: the ages on the planets, the daily flights and the missions keep to PLANETS.
const DWARFS = [
  { name: "Ceres", dwarf: true, au: 2.77, years: 4.6, radius: 469.7 / 6371, color: 0x8c8c8c, texture: "textures/ceres.jpg", bump: 4, noteKey: "ceresNote" },
  { name: "Pluto", dwarf: true, au: 39.48, years: 247.94, radius: 1188 / 6371, color: 0xb9a48c, texture: "textures/pluto.jpg", bump: 3, noteKey: "plutoNote" },
];
// Sidereal rotation periods in hours, from the NASA Planetary Fact Sheet (nssdc.gsfc.nasa.gov, metric,
// rounded as printed there; Earth and Mars from their own sheets). A minus sign means the planet turns
// the other way, as Venus and Uranus do. The axis tilts are not applied yet, every planet spins about
// its own up axis (Saturn's and its rings' tilt aside).
const ROTATION_HOURS = {
  Mercury: 1407.6,
  Venus: -5832.5,
  Earth: 23.9345,
  Mars: 24.6229,
  Jupiter: 9.9,
  Saturn: 10.7,
  Uranus: -17.2,
  Neptune: 16.1,
  Ceres: 9.07417, // Small-Body Database
  Pluto: -153.2928, // NASA Pluto Fact Sheet, it turns the other way
};
// Real orbits, from JPL (NASA), made by src/fetch_jpl.py and src/build_orbits.py. The eight planets sit where
// their Keplerian elements put them on the day of the visit (JPL "Approximate Positions of the Major Planets",
// good to a few arc minutes to hours of arc over 1800 to 2050), the comets and interstellar objects are
// computed from the elements of the Small-Body Database, the spacecraft come from the flight paths of
// Horizons. The clock of the page starts on today's date and runs with the time slider. The map is still the
// squeezed one: a distance r in AU is drawn as 0.3 * sqrt(r) in the direction it really has.
// The ecliptic is the flat plane of the Solar System view, it is not tilted against the star coordinates.
const ORBITS = await (await fetch("data/orbits.json")).json();
// What the official sources say about some of the habitable candidates, besides the numbers: { "<planet>": { src, de, en } }. Only what was read there.
const HAB_FACTS = await (await fetch("data/habfacts.json")).json();
// a dwarf planet without its orbit (an orbits.json from before them, still in a cache) is left out rather than breaking the page
const DWARF_ORBITS = ORBITS.dwarfs ?? {};
const SOLAR_BODIES = [...PLANETS, ...DWARFS.filter((d) => DWARF_ORBITS[d.name])];
const DEG = Math.PI / 180;
const JD_AT_LOAD = Date.now() / 86400000 + 2440587.5; // the Julian day of this moment
const GAUSS_K = 0.01720209895; // rad per day, for a body of one AU
const LIGHT_MINUTES_PER_AU = 8.31675;

function solveKepler(M, e) {
  let E = e < 0.8 ? M : M < 0 ? -Math.PI : Math.PI; // on the side of M: from the other side Newton can jump about
  for (let i = 0; i < 80; i++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return E;
}
function solveHyperbolic(M, e) {
  let H = Math.asinh(M / e);
  for (let i = 0; i < 80; i++) {
    const d = (e * Math.sinh(H) - H - M) / (e * Math.cosh(H) - 1);
    H -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return H;
}
// A point in the plane of the orbit (xp towards the perihelion) turned into ecliptic coordinates in AU.
function orbitToEcliptic(xp, yp, incl, node, peri) {
  const cw = Math.cos(peri * DEG), sw = Math.sin(peri * DEG);
  const cO = Math.cos(node * DEG), sO = Math.sin(node * DEG);
  const ci = Math.cos(incl * DEG), si = Math.sin(incl * DEG);
  return {
    x: (cw * cO - sw * sO * ci) * xp + (-sw * cO - cw * sO * ci) * yp,
    y: (cw * sO + sw * cO * ci) * xp + (-sw * sO + cw * cO * ci) * yp,
    z: sw * si * xp + cw * si * yp,
  };
}
// The row of the table at a time: element = value + rate * centuries since J2000.
function planetElements(row, jd) {
  const T = (jd - 2451545) / 36525;
  const el = {};
  for (const k of Object.keys(row.value)) el[k] = row.value[k] + row.rate[k] * T;
  return el;
}
function planetPosition(row, jd) {
  const el = planetElements(row, jd);
  const peri = el.peri - el.node; // the argument of the perihelion
  let M = (el.L - el.peri) % 360;
  if (M > 180) M -= 360;
  if (M < -180) M += 360;
  const E = solveKepler(M * DEG, el.e);
  return orbitToEcliptic(el.a * (Math.cos(E) - el.e), el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E), el.I, el.node, peri);
}
// A small body from the elements of the Small-Body Database (a, e, i, om, w in degrees, tp the Julian day of the perihelion).
function bodyPosition(el, jd) {
  const n = el.n !== undefined ? el.n * DEG : GAUSS_K / Math.sqrt(Math.abs(el.a) ** 3); // rad per day
  const M = n * (jd - el.tp);
  if (el.e < 1) {
    const Mn = ((((M + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    const E = solveKepler(Mn, el.e);
    return orbitToEcliptic(el.a * (Math.cos(E) - el.e), el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E), el.i, el.om, el.w);
  }
  const H = solveHyperbolic(M, el.e);
  return orbitToEcliptic(el.a * (Math.cosh(H) - el.e), -el.a * Math.sqrt(el.e * el.e - 1) * Math.sinh(H), el.i, el.om, el.w);
}
// Points of the whole orbit in ecliptic AU. An ellipse is one full turn, a hyperbola is cut at 60 AU from the Sun.
function orbitCurve(el, count = 160) {
  const out = [];
  if (el.e < 1) {
    for (let k = 0; k <= count; k++) {
      const E = (k / count) * 2 * Math.PI;
      out.push(orbitToEcliptic(el.a * (Math.cos(E) - el.e), el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E), el.i, el.om, el.w));
    }
  } else {
    const hMax = Math.acosh(Math.max(1, (60 / Math.abs(el.a) + 1) / el.e));
    for (let k = 0; k <= count; k++) {
      const H = (-1 + (2 * k) / count) * hMax;
      out.push(orbitToEcliptic(el.a * (Math.cosh(H) - el.e), -el.a * Math.sqrt(el.e * el.e - 1) * Math.sinh(H), el.i, el.om, el.w));
    }
  }
  return out;
}
// Ecliptic AU to the map of the Solar System view. The plane of the ecliptic is the flat plane, the north is up.
function mapEcliptic(p, out) {
  if (realScale) return out.set(p.x * REAL_K, p.z * REAL_K, -p.y * REAL_K);
  const r = Math.hypot(p.x, p.y, p.z);
  const k = r > 0 ? (0.3 * Math.sqrt(r)) / r : 0;
  return out.set(p.x * k, p.z * k, -p.y * k);
}
// The rows of the planet table for our names; Earth has the Earth-Moon barycentre.
const ELEMENT_ROW = { Mercury: "Mercury", Venus: "Venus", Earth: "EM Bary", Mars: "Mars", Jupiter: "Jupiter", Saturn: "Saturn", Uranus: "Uranus", Neptune: "Neptune" };
const jdToDate = (jd) => new Date((jd - 2440587.5) * 86400000);

// Every name above a body. declutterLabels fades out the ones that would lie on top of a nearer one.
const allLabels = new Set();
// While a trip of the planner is flying (turn to exit), the names above the bodies, the green habitable zone and the story panel are
// switched off, so the view of the flight is clean. See setQuiet. The names fade out through their normal fade.
let quiet = false;
const labelPoint = new THREE.Vector3();
// true when the label and everything above it is visible, false when something is hidden, null when it is no
// longer in the scene (its system was taken down)
function labelShown(sprite) {
  let shown = true;
  let o = sprite;
  for (; o.parent; o = o.parent) if (!o.visible) shown = false;
  if (o !== scene) return null;
  return shown;
}
// The name of a star of the Gaia layer is wanted when the camera is near that star (up to about 20 light years)
// or far out on the overview of the neighbourhood (more than about 150 light years from the Sun), and not
// in between, where it would hang in the middle of the Solar System. 1 shown, 0 hidden.
function nearOnly(sprite) {
  const star = sprite.userData.gaiaStar;
  if (!star) return 1;
  const cam = gaiaCameraTmp; // the camera in real light years, see updateCameraReal
  const toStar = Math.hypot(star.x - cam.x, star.y - cam.y, star.z - cam.z);
  const near = 1 - THREE.MathUtils.smoothstep(toStar, 8, 20);
  const far = THREE.MathUtils.smoothstep(cam.length(), 120, 250);
  return Math.max(near, far);
}

// At the picture of a discovery no name of the map stands in it: no far star, and where the picture hides the Solar System, only its own names.
function foreignName(s) {
  if (!exhibit) return false;
  if (exhibit.marks.includes(s)) return false;
  for (let o = s; o; o = o.parent) if (o === exhibit.model) return false;
  return !!s.userData.gaiaStar || !!EXHIBITS[exhibit.name].hideSolar;
}
function declutterLabels() {
  const introFade = solar.belt.material.uniforms.uFade.value; // at the start the names come in together with the asteroid belt (stepBeltIntro)
  if (quiet) {
    for (const s of allLabels) {
      s.userData.fade -= s.userData.fade * 0.2;
      s.material.opacity = s.userData.fade * nearOnly(s) * introFade;
    }
    return;
  }
  const W = window.innerWidth;
  const H = window.innerHeight;
  const entries = [];
  for (const s of allLabels) {
    const shown = labelShown(s);
    if (shown === null) {
      allLabels.delete(s);
      continue;
    }
    if (!shown) continue;
    if (foreignName(s)) {
      s.material.opacity = 0;
      continue;
    }
    if (nearOnly(s) < 0.02) {
      s.material.opacity = 0; // out of range, and it must not keep other names away either
      continue;
    }
    s.getWorldPosition(labelPoint);
    const distance = camera.position.distanceTo(labelPoint);
    labelPoint.project(camera);
    if (labelPoint.z > 1 || Math.abs(labelPoint.x) > 1.2 || Math.abs(labelPoint.y) > 1.2) continue;
    entries.push({ s, x: (labelPoint.x * 0.5 + 0.5) * W, y: (0.5 - labelPoint.y * 0.5) * H, distance });
  }
  // the nearer name wins, but the name of a moon always gives way to the others (Kallisto hid Jupiter)
  entries.sort((a, b) => (a.s.userData.minor ? 1 : 0) - (b.s.userData.minor ? 1 : 0) || a.distance - b.distance);
  const taken = [];
  for (const { s, x, y } of entries) {
    const w = s.scale.x * H;
    const h = s.scale.y * H;
    const box = { x0: x - w / 2, x1: x + w / 2, y0: y - 1.3 * h, y1: y - 0.3 * h }; // the text sits above its point
    const covered = !s.userData.always && taken.some((t) => box.x0 < t.x1 && box.x1 > t.x0 && box.y0 < t.y1 && box.y1 > t.y0); // always: a table of names that never overlap
    s.userData.fade += ((covered ? 0 : 1) - s.userData.fade) * 0.2;
    s.material.opacity = s.userData.fade * nearOnly(s) * introFade * (s.userData.veil ?? 1);
    if (!covered) taken.push(box);
  }
}

// a name on a dark plate, for places where the ground behind it is bright (the rings of Saturn)
function onDark(sprite, text) {
  const c = sprite.material.map.image;
  const g = c.getContext("2d");
  g.clearRect(0, 0, c.width, 32);
  const wide = Math.min(c.width, g.measureText(text).width + 22);
  g.shadowBlur = 0;
  g.fillStyle = "rgba(0, 0, 0, 0.88)";
  g.beginPath();
  g.roundRect((c.width - wide) / 2, 1, wide, 30, 9);
  g.fill();
  g.fillStyle = "#ffffff";
  g.fillText(text, c.width / 2, 22, c.width - 14);
  sprite.material.map.needsUpdate = true;
}
function labelSprite(text, width = Math.max(128, Math.ceil((text.length * 11 + 20) / 32) * 32)) {
  // The canvas is as wide as the text needs, a long name (Teegarden's Star b) was cut at both ends in 128 pixels.
  const c = document.createElement("canvas");
  c.width = width;
  c.height = 32;
  const g = c.getContext("2d");
  g.fillStyle = "#dfe6f3";
  g.font = "500 19px system-ui, 'Segoe UI', sans-serif";
  g.textAlign = "center";
  g.shadowColor = "rgba(0, 0, 0, 0.85)"; // a soft dark edge keeps the letters readable on bright ground
  g.shadowBlur = 5;
  g.fillText(text, width / 2, 22);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), sizeAttenuation: false, depthTest: false, transparent: true })
  );
  sprite.scale.set(0.16 * (width / 128), 0.04, 1);
  sprite.center.set(0.5, -0.3); // the text sits above the planet
  sprite.renderOrder = 5; // drawn last, so no picture lies over a name (the dark edge of the black hole)
  sprite.userData.fade = 1; // 1 shown, 0 hidden because another label is in the way, see declutterLabels
  allLabels.add(sprite);
  // The text can be changed later, the labels of our own system follow the language of the page.
  sprite.userData.textShare = g.measureText(text).width / width; // how much of the sprite the letters fill, for a tap on the name
  sprite.userData.setText = (next) => {
    g.clearRect(0, 0, width, 32);
    g.fillText(next, width / 2, 22);
    sprite.userData.textShare = g.measureText(next).width / width;
    sprite.material.map.needsUpdate = true;
  };
  return sprite;
}

// A textured planet is lit by the star, so it shows a day and a night side. Plain planets
// are just coloured and need no light.
const textureLoader = new THREE.TextureLoader();
// The pictures that the first view needs (the Earth and the Moon): the start waits for them, see the first flight at the end of this file.
const startupPictures = [];
{
  const load = textureLoader.load.bind(textureLoader);
  textureLoader.load = (file, onLoad, onProgress, onError) => {
    let settle;
    startupPictures.push(new Promise((resolve) => (settle = resolve)));
    return load(
      file,
      (texture) => (onLoad?.(texture), settle()),
      onProgress,
      (error) => (onError?.(error), settle())
    );
  };
}
// The photo of the Milky Way (the 360 degree sky) loads behind the loading screen like the Earth, instead of after the first flight
// (November 2026: it came in too late). The start waits for it (at most 5 s, see the first flight at the end of this file).
{
  const i = lateQueue.findIndex((x) => x.file === "textures/milkyway.jpg");
  if (i >= 0) {
    const [item] = lateQueue.splice(i, 1);
    textureLoader.load(item.file, (texture) => item.ready(texture, () => renderer.initTexture(texture)));
  }
}

// Look of an exoplanet. Nobody has seen the surface of one, so this is a schematic that only
// uses what is measured: the type comes from the radius, the tint from the temperature and the
// light from the direction of the star. What it does NOT show on purpose: continents, oceans,
// clouds, ice caps, rings, city lights. The patterns are calm and low contrast; only the gas
// giants have bands, because that is what gas giants are known to look like in our own system.
const PLANET_VERTEX = `
  varying vec3 vPos;
  varying vec3 vNormal;      // world directions, for the light of the star
  varying vec3 vNormalView;  // view directions, for the glow at the edge
  varying vec3 vView;
  void main() {
    vPos = position;
    // The groups are only moved, never rotated, so this is the normal in world directions.
    vNormal = normalize(mat3(modelMatrix) * normal);
    vNormalView = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;

const PLANET_FRAGMENT = `
  uniform int uType;        // 0 rocky, 1 mini-Neptune, 2 Neptune-like, 3 gas giant, 4 unknown
  uniform float uTemp;      // equilibrium temperature in K, 0 when unknown
  uniform float uSeed;
  uniform vec3 uLightDir;   // from the planet towards its star
  uniform float uAtmosphere; // 1 for planets with a thick gas envelope, 0 otherwise
  uniform float uArt;        // 1 in the artistic look: invented patterns on top of the colour
  uniform sampler2D uRock;   // a painted surface for the rocky worlds (textures/rock), used once it has loaded
  uniform float uRockOn;
  uniform sampler2D uDetail; // a close-up ground picture (textures/detail) that tiles over the rocky planets, only its fine structure
  uniform float uDetailOn;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vNormalView;
  varying vec3 vView;
  uniform int uForce;       // -1 for none, otherwise the number of the world kind to draw
  ${NOISE_GLSL}
  // The ground picture laid on in three directions and mixed by where the surface faces, so that it does not stretch at the poles.
  float detailTri(vec3 n) {
    vec3 w = pow(abs(n), vec3(4.0));
    w /= w.x + w.y + w.z;
    vec3 q = n * 3.2 + seedOffset(uSeed);
    return texture2D(uDetail, q.yz).r * w.x + texture2D(uDetail, q.xz).r * w.y + texture2D(uDetail, q.xy).r * w.z;
  }
  // The painted surface read as a sphere; near the seam the slope of the other half is used, so that no line shows.
  vec3 paintedColour(vec3 n) {
    vec2 uvA = vec2(atan(n.z, n.x) * 0.159155 + 0.5, asin(clamp(n.y, -1.0, 1.0)) * 0.31831 + 0.5);
    vec2 uvB = vec2(fract(uvA.x + 0.5), uvA.y);
    vec2 dxA = dFdx(uvA), dyA = dFdy(uvA);
    vec2 dxB = dFdx(uvB), dyB = dFdy(uvB);
    if (abs(dxB.x) + abs(dyB.x) < abs(dxA.x) + abs(dyA.x)) { dxA = dxB; dyA = dyB; }
    return pow(textureGrad(uRock, uvA, dxA, dyA).rgb, vec3(1.0 / 2.2));
  }

  void main() {
    vec3 n = normalize(vPos);
    vec3 p = n * 3.0 + seedOffset(uSeed);
    vec3 base;
    if (uType == 0) {
      // Rocky: a calm grey brown with a faint mottling, nothing that looks like a landscape.
      base = mix(vec3(0.36, 0.33, 0.30), vec3(0.48, 0.44, 0.40), fbm(p * 2.0));
    } else if (uType == 1) {
      // Mini-Neptune: a hazy pale teal, nearly smooth.
      base = mix(vec3(0.44, 0.60, 0.64), vec3(0.60, 0.72, 0.75), fbm(vec3(p.x, p.y * 0.6, p.z) * 1.5));
    } else if (uType == 2) {
      // Neptune-like: blue with soft, broad bands.
      float bands = noise(vec3(0.0, n.y * 4.0 + fbm(p) * 0.8, 0.0) + seedOffset(uSeed));
      base = mix(vec3(0.14, 0.28, 0.60), vec3(0.28, 0.48, 0.78), bands);
    } else if (uType == 3) {
      // Gas giant: horizontal bands that are bent a little by noise.
      float w = n.y * 7.0 + 1.6 * fbm(vec3(p.x * 1.2, p.y * 0.4, p.z * 1.2));
      base = mix(vec3(0.68, 0.40, 0.20), vec3(0.94, 0.80, 0.56), 0.5 + 0.5 * sin(w * 3.0));
    } else {
      base = vec3(0.45);
    }

    // Very hot planets look darker and redder, cold ones slightly bluer.
    float hot = smoothstep(1000.0, 2200.0, uTemp);
    float cold = uTemp > 0.0 ? smoothstep(250.0, 120.0, uTemp) : 0.0;
    base = mix(base, base * vec3(1.25, 0.8, 0.65), hot * 0.6);
    base = mix(base, base * vec3(0.85, 0.95, 1.1), cold * 0.5);

    // Artistic look. Every planet is drawn as one kind of world. The temperature decides which kinds
    // are possible (molten, hot, temperate, frozen) and a number drawn from the planet's name picks
    // one of them, so neighbours do not look alike. The colours, patterns and clouds are invented.
    // They are switched on by the user and labelled as such in the panel.
    vec3 emit = vec3(0.0);     // light the planet gives off itself, like lava
    float reliefAmount = 0.3;  // how strongly the invented terrain bends the light
    float gloss = 0.0;         // 0 dull, 1 shiny: a soft highlight of the star on the surface
    if (uArt > 0.5) {
      float rA = rnd(uSeed, 11.0);
      float rFreq = rnd(uSeed, 5.0);
      float jitter = rnd(uSeed, 12.0) - 0.5;

      if (uType == 0) {
        // Kinds of rocky world: 0 lava, 1 rust desert, 2 slate, 3 ash, 4 sand desert, 5 dusty ice, 6 umber.
        // How often each kind comes up is a choice of looks. The dark ash world is the rarest one,
        // seven in a row of them made the whole set look dull.
        int arch;
        if (uTemp >= 900.0) arch = 0;                                                  // molten
        else if (uTemp > 0.0 && uTemp < 230.0) arch = rA < 0.35 ? 5 : (rA < 0.5 ? 3 : (rA < 0.75 ? 1 : 4));  // cold: ice, ash, rust, sand
        else if (uTemp >= 450.0) arch = rA < 0.45 ? 4 : (rA < 0.8 ? 1 : 3);            // hot: sand, rust, ash
        else arch = rA < 0.25 ? 1 : (rA < 0.5 ? 2 : (rA < 0.6 ? 3 : (rA < 0.8 ? 4 : 6)));  // temperate: rust, slate, ash, sand, umber
        if (uForce >= 0) arch = uForce;  // a few planets are set to a look by hand, see FORCED_LOOK

        // Shared building blocks: a bent coordinate, then large, medium and fine structure.
        vec3 warp = vec3(fbm(p * 1.2), fbm(p * 1.2 + 5.2), fbm(p * 1.2 + 9.7));
        vec3 q = p + 0.5 * (warp - 0.5);
        float large = fbm(q * 1.4 + 3.0);
        float mid = fbm(q * 3.5);
        float fine = fbm(q * 9.0);

        if (arch == 0) {
          // Lava: a dark crust with a glowing net of cracks, hotter spots where it is thin.
          vec3 crust = vec3(0.13, 0.045, 0.035) * (0.8 + 0.5 * mid);
          float vein = pow(1.0 - abs(2.0 * fbm(q * 5.0 + 17.0) - 1.0), 5.0);
          float vein2 = pow(1.0 - abs(2.0 * fbm(q * 11.0 + 31.0) - 1.0), 7.0);
          float lava = clamp(vein * 0.9 + vein2 * 0.6 + smoothstep(0.62, 0.8, large) * 0.6, 0.0, 1.0);
          base = crust;
          emit = mix(vec3(0.9, 0.2, 0.03), vec3(1.0, 0.75, 0.2), lava * lava) * lava * 1.3;
          reliefAmount = 0.25;
        } else if (arch == 1) {
          // Rust desert: salmon red dust, dark basins, soft light patches.
          base = mix(vec3(0.78, 0.38, 0.30), vec3(0.36, 0.16, 0.14), smoothstep(0.45, 0.65, large));
          base = mix(base, vec3(0.92, 0.58, 0.46), smoothstep(0.55, 0.8, mid) * 0.5);
          base *= 0.9 + 0.2 * fine;
        } else if (arch == 2) {
          // Slate world: grey blue plains and lighter grey brown highlands, no clouds. It was a blue ocean
          // world with clouds first (and teal and green before that), but nothing says a planet like this
          // has water, so a strong blue was claiming too much.
          vec3 sea = mix(vec3(0.34, 0.37, 0.43), vec3(0.48, 0.51, 0.57), mid);
          vec3 land = mix(vec3(0.50, 0.48, 0.45), vec3(0.68, 0.64, 0.58), fine);
          float isLand = smoothstep(0.52, 0.58, large);
          base = mix(sea, land, isLand);
          reliefAmount = 0.12 + 0.25 * isLand; // the plains show a little relief too, so that the middle of the disc is not smooth
          base *= 0.9 + 0.2 * fine;
        } else if (arch == 3) {
          // Ash world: dark charcoal with faint lighter wisps.
          base = mix(vec3(0.24, 0.26, 0.31), vec3(0.46, 0.49, 0.55), mid) * (0.85 + 0.3 * fine);
          float wisp = smoothstep(0.6, 0.85, noise(vec3(n.x * 2.5, n.y * 10.0, n.z * 2.5) + seedOffset(uSeed * 3.0)));
          base = mix(base, vec3(0.62, 0.66, 0.72), wisp * 0.35);
        } else if (arch == 4) {
          // Sand desert: tan with darker rock and soft mottling. It had regular dune stripes first (a sine),
          // they looked like a faint zebra, so the mottling is plain noise now.
          float mottle = fbm(q * 2.5 + 13.0);
          base = mix(vec3(0.76, 0.60, 0.36), vec3(0.45, 0.32, 0.22), smoothstep(0.5, 0.7, large));
          base *= (0.88 + 0.16 * mottle) * (0.9 + 0.2 * fine);
        } else if (arch == 5) {
          // Dusty ice world: dark teal slate ice with faint cracks and torn patches of ochre dust, thickest
          // around one region, the patches stretched diagonally. It was pale blue with cracks first.
          // The slate is a muted grey blue, a little glossy like wet ice; the ochre patches are small.
          base = mix(vec3(0.17, 0.22, 0.27), vec3(0.28, 0.34, 0.40), mid);
          float crack = pow(1.0 - abs(2.0 * fbm(q * 6.0 + 23.0) - 1.0), 8.0);
          base = mix(base, vec3(0.09, 0.12, 0.17), crack * 0.5);
          float region = smoothstep(0.2, 0.75, fbm(q * 1.1 + 31.0));
          vec3 along = vec3(n.x * 14.0 + n.y * 8.0, n.y * 34.0 - n.x * 10.0, n.z * 14.0);
          float streak = fbm(along + seedOffset(uSeed * 3.0));
          float grit = fbm(n * 60.0 + seedOffset(uSeed * 5.0));
          float dust = smoothstep(0.60, 0.70, streak + 0.22 * region) * smoothstep(0.42, 0.66, grit + 0.3 * region);
          dust *= 0.4 + 0.6 * region;
          base = mix(base, mix(vec3(0.92, 0.64, 0.30), vec3(1.0, 0.80, 0.44), grit), dust);
          gloss = 1.0 - dust; // only the slate shines, the dust is dull
          reliefAmount = 0.15;
        } else {
          // Umber world: cool grey brown ground with darker patches. It was olive green first, which
          // looked bad on the several planets that got it.
          base = mix(vec3(0.38, 0.30, 0.26), vec3(0.60, 0.50, 0.42), large) * (0.85 + 0.3 * mid);
          base = mix(base, vec3(0.22, 0.17, 0.15), smoothstep(0.58, 0.72, mid) * 0.5);
        }
        // Fine grain over all of the ground (not the lava crust), so that the part facing us shows rock and dust too and not only the edge.
        // A painted surface (invented, see THIRD_PARTY_NOTICES) takes the place of the patterns for the dry worlds; the lava and the dusty
        // ice keep their own. The map is read as a sphere; near the seam the slope of the other half is used, so that no line shows.
        bool painted = uRockOn > 0.5 && arch != 0 && arch != 5;
        if (painted) {
          base = paintedColour(n);
          reliefAmount = 0.12;
          emit = vec3(0.0);
          gloss = 0.0;
        }
        // The close-up ground (craters, cracks, dunes) over the colour: it is only its fine structure, 0.5 is plain ground.
        if (uDetailOn > 0.5 && arch != 0) base *= clamp(1.0 + 0.9 * (detailTri(n) - 0.5), 0.3, 1.7);
        // The light comes from the front in the middle of the disc, so the relief shows little there; this is colour, not light: grain, and
        // darker and lighter patches of ground of a hand's width, so that the middle shows rock and dust like the edge does.
        if (arch != 0 && !painted) {
          float grain = fbm(n * 45.0 + seedOffset(uSeed * 4.0));
          float blot = fbm(n * 16.0 + seedOffset(uSeed * 6.0));
          base *= (0.76 + 0.48 * grain) * (0.78 + 0.44 * smoothstep(0.3, 0.7, blot));
        }
        // A little hue shift per planet, so two planets of the same kind are still not the same.
        base *= vec3(1.0 + 0.16 * jitter, 1.0, 1.0 - 0.16 * jitter);
      } else if (uType == 1 || uType == 2) {
        // Mini-Neptune and Neptune-like: one of four colour families, soft bands, a few lighter swirls.
        float rP = rnd(uSeed, 14.0);
        vec3 low;
        vec3 high;
        if (rP < 0.3) { low = vec3(0.14, 0.30, 0.58); high = vec3(0.32, 0.52, 0.82); }
        else if (rP < 0.55) { low = vec3(0.20, 0.45, 0.28); high = vec3(0.45, 0.70, 0.40); }
        else if (rP < 0.8) { low = vec3(0.38, 0.30, 0.60); high = vec3(0.62, 0.55, 0.82); }
        else { low = vec3(0.30, 0.55, 0.62); high = vec3(0.60, 0.80, 0.82); }
        float bands = 0.5 + 0.5 * sin(n.y * mix(6.0, 12.0, rFreq) + 2.5 * fbm(p * 1.5));
        base = mix(low, high, 0.12 + 0.6 * bands + 0.2 * fbm(p * 2.0));
        base = mix(base, base * 1.3, smoothstep(0.66, 0.82, fbm(p * 2.5 + 4.0)) * 0.6);
        base = mix(base, base * vec3(1.25, 0.8, 0.65), hot * 0.6);
        base = mix(base, base * vec3(0.85, 0.95, 1.1), cold * 0.5);
        if (uRockOn > 0.5) base = paintedColour(n); // a painted picture instead of the bands
      } else if (uType == 3) {
        // Gas giant: one of four colour families, strong bands and one oval storm.
        float rP = rnd(uSeed, 14.0);
        vec3 low;
        vec3 high;
        if (rP < 0.3) { low = vec3(0.68, 0.40, 0.20); high = vec3(0.94, 0.80, 0.56); }
        else if (rP < 0.55) { low = vec3(0.60, 0.22, 0.12); high = vec3(0.92, 0.55, 0.28); }
        else if (rP < 0.8) { low = vec3(0.25, 0.33, 0.50); high = vec3(0.60, 0.70, 0.82); }
        else { low = vec3(0.70, 0.62, 0.45); high = vec3(0.95, 0.90, 0.75); }
        float bands = 0.5 + 0.5 * sin(n.y * mix(14.0, 28.0, rFreq) + 2.5 * fbm(p * 1.5));
        base = mix(low, high, 0.1 + 0.8 * bands);
        float lon = atan(n.z, n.x);
        float dLon = mod(lon - fract(uSeed * 0.37) * 6.28 + 3.14159, 6.28318) - 3.14159;
        float storm = smoothstep(0.28, 0.0, length(vec2(dLon * 0.6, (n.y + 0.3) * 1.7)));
        base = mix(base, base * vec3(1.25, 0.78, 0.65) + 0.04, storm * 0.85);
        base = mix(base, base * vec3(1.25, 0.8, 0.65), hot * 0.6);
        base = mix(base, base * vec3(0.85, 0.95, 1.1), cold * 0.5);
        if (uRockOn > 0.5) base = paintedColour(n);
      }
    }

    vec3 nrm = normalize(vNormal);
    if (uArt > 0.5 && uType == 0) {
      // Relief: the light is bent by the slope of a noise height field, so the ground shows
      // ridges and hollows in the light. Invented terrain, like the patterns above.
      vec3 rq = n * 7.0 + seedOffset(uSeed);
      vec3 e = vec3(0.03, 0.0, 0.0);
      float h = fbm(rq);
      vec3 grad = vec3(fbm(rq + e.xyy) - h, fbm(rq + e.yxy) - h, fbm(rq + e.yyx) - h) / 0.03;
      // and a second, finer field on top of it: small ridges, stones and hollows, which are what is seen in the middle of the disc
      vec3 rq2 = n * 28.0 + seedOffset(uSeed * 2.0);
      vec3 e2 = vec3(0.012, 0.0, 0.0);
      float h2 = fbm(rq2);
      vec3 grad2 = vec3(fbm(rq2 + e2.xyy) - h2, fbm(rq2 + e2.yxy) - h2, fbm(rq2 + e2.yyx) - h2) / 0.012;
      grad += 0.6 * grad2;
      nrm = normalize(nrm - reliefAmount * (grad - dot(grad, nrm) * nrm));
    }

    // The side facing the star is lit, the other side is dark. A hot planet glows a little there.
    float facing = dot(nrm, normalize(uLightDir));
    float light = 0.3 + 0.7 * smoothstep(-0.05, 0.6, facing);
    vec3 nightGlow = hot * (1.0 - smoothstep(-0.1, 0.3, facing)) * vec3(0.9, 0.25, 0.08) * 0.5;

    // A soft glow at the edge. In the schematic look only for the gas planets: from their radius
    // and mass we know they are wrapped in a thick envelope. Rocky planets get none, nothing is
    // known about their air. The artistic look gives every planet a thin one, as an illustration.
    float rim = pow(1.0 - max(dot(normalize(vNormalView), normalize(vView)), 0.0), 3.0);
    vec3 haze = base * 1.5; // in the colour of the planet, an added grey would turn the rim white
    float atmosphereAmount = uAtmosphere + uArt * (1.0 - uAtmosphere) * 0.45;
    vec3 atmosphere = atmosphereAmount * rim * haze * (0.25 + 0.75 * light);

    // The colours in this shader are written as ordinary screen colours (sRGB). The renderer turns
    // the result into screen colours once more in the last line, so here it is first turned into
    // linear light. Without this step every colour came out too pale and washed towards white.
    float limbDark = mix(0.8, 1.0, pow(max(dot(normalize(vNormalView), normalize(vView)), 0.0), 0.35)); // the disc a little darker towards its edge, as in photos
    vec3 colour = base * light * limbDark + nightGlow + atmosphere + emit * (0.7 + 0.5 * light);
    // Soft highlight where the star is mirrored, only on the shiny surfaces.
    vec3 halfway = normalize(normalize(uLightDir) + normalize(vView));
    colour += vec3(0.7, 0.8, 0.95) * pow(max(dot(nrm, halfway), 0.0), 40.0) * gloss * 0.45 * smoothstep(0.0, 0.2, facing);
    gl_FragColor = vec4(pow(max(colour, vec3(0.0)), vec3(2.2)), 1.0);
    #include <colorspace_fragment>
  }`;

// Saturn's rings with the real proportions, measured in Saturn radii (equatorial radius
// 60,268 km): C ring from 1.24, B ring from 1.53, the Cassini Division from 1.95, A ring from
// 2.03 to 2.27, with the narrow Encke gap at 2.22. Brightness differences between the rings are
// drawn from their known look, the fine streaks are schematic noise, not the real ring structure.
const RING_INNER = 1.239;
const RING_OUTER = 2.269;
const SATURN_TILT = (26.73 * Math.PI) / 180; // axial tilt, the direction of the tilt is arbitrary here
const RING_VERTEX = `
  varying vec3 vPos;
  void main() {
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const RING_FRAGMENT = `
  uniform float uPlanetRadius;
  uniform vec3 uLightDir;   // from the planet towards the Sun, updated every frame
  uniform float uTilt;      // the tilt of the ring plane, to get the Sun into the planet's own frame
  varying vec3 vPos;
  ${NOISE_GLSL}
  // The shadow of the planet: seen from a point of the rings the planet hides the Sun when the line to the Sun
  // passes within one planet radius of the centre and the planet lies on the Sun's side of the point.
  float planetShadow() {
    float c = cos(-uTilt);
    float s = sin(-uTilt);
    vec3 L = normalize(vec3(c * uLightDir.x - s * uLightDir.y, s * uLightDir.x + c * uLightDir.y, uLightDir.z));
    vec3 H = vec3(vPos.x, 0.0, -vPos.y); // the ring geometry lies in the xy plane before it is laid flat
    float along = dot(H, L);
    if (along >= 0.0) return 0.0; // the point is on the Sun's side of the planet
    float miss = sqrt(max(dot(H, H) - along * along, 0.0)) / uPlanetRadius;
    return 1.0 - smoothstep(0.96, 1.04, miss);
  }
  float band(float r, float a, float b) {
    return smoothstep(a - 0.006, a + 0.006, r) * (1.0 - smoothstep(b - 0.006, b + 0.006, r));
  }
  void main() {
    float r = length(vPos.xy) / uPlanetRadius; // distance from Saturn in Saturn radii
    float c = band(r, 1.239, 1.527);
    float b = band(r, 1.527, 1.951);
    float cassini = band(r, 1.951, 2.027);
    float a = band(r, 2.027, 2.269);
    float alpha = 0.2 * c + 0.92 * b + 0.04 * cassini + 0.62 * a;
    alpha *= 1.0 - 0.9 * (1.0 - smoothstep(0.0, 0.008, abs(r - 2.217))); // Encke gap
    float streaks = noise(vec3(r * 70.0, 3.0, 0.0));
    alpha *= 0.65 + 0.7 * streaks;
    vec3 colour = mix(vec3(0.50, 0.45, 0.40), vec3(0.88, 0.80, 0.66), clamp(0.3 * c + b + a * 0.8, 0.0, 1.0));
    colour *= 1.0 - 0.9 * planetShadow(); // the dark wedge that Saturn throws on its rings
    gl_FragColor = vec4(colour, clamp(alpha, 0.0, 1.0));
    #include <colorspace_fragment>
  }`;

function saturnRings(planetRadius) {
  const flat = new THREE.Mesh(
    new THREE.RingGeometry(RING_INNER * planetRadius, RING_OUTER * planetRadius, 128, 1),
    new THREE.ShaderMaterial({
      uniforms: {
        uPlanetRadius: { value: planetRadius },
        uLightDir: { value: new THREE.Vector3(0, 0, 1) }, // updated every frame from the orbit, see stepSystem
        uTilt: { value: SATURN_TILT },
      },
      vertexShader: RING_VERTEX,
      fragmentShader: RING_FRAGMENT,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  flat.rotation.x = -Math.PI / 2; // a ring is born standing up, lay it into the orbit plane
  const tilted = new THREE.Group();
  tilted.rotation.z = SATURN_TILT;
  tilted.add(flat);
  tilted.userData.material = flat.material; // stepSystem gives it the direction of the Sun
  return tilted;
}

// The rings of Uranus: ten narrow, dark rings. Radii are the mid radii from the NASA PDS Rings Node
// "Vital Statistics for Uranus's Rings" (Showalter & Lissauer 2006), ring 6 from arXiv 1307.3230
// (Dynamics of the dust rings and satellites of Uranus), divided by Uranus's equatorial radius of 25,559 km. The real rings
// are only a few kilometres wide, far too thin to see at this scale, so every line is drawn about 100
// times wider than it is. The tilt is the same display tilt as Saturn's, the real axis lies almost
// in the orbit plane (98 degrees), which would show the rings edge on from our camera.
// Each entry: radius in planet radii, half width as drawn, brightness.
const URANUS_RINGS = [
  [41837, 0.5], [42234, 0.5], [42571, 0.5], [44718, 0.6], [45661, 0.6],
  [47176, 0.4], [47627, 0.5], [48300, 0.5], [50024, 0.5], [51149, 1.0],
].map(([km, strength]) => [km / 25559, km === 51149 ? 0.012 : 0.005, strength]);

// The rings of Neptune, from the NASA NSSDC Neptunian Rings Fact Sheet and the PDS Rings Node
// "Vital Statistics for Neptune's Rings", divided by Neptune's equatorial radius of 24,764 km:
// Galle 41,900 km (a faint wide band, about 2,000 km), Le Verrier 53,200 km (narrow), Lassell as a
// faint band from 53,200 to 57,200 km (centre 55,200 km, width 4,000 km), Arago 57,200 km (narrow)
// and Adams 62,933 km (narrow). The narrow ones are drawn wider than they are, Galle and Lassell as
// they are. Neptune's rings are even fainter than Uranus's. Adams really has bright arcs, which are
// not drawn here, it is shown as an even ring.
const NEPTUNE_RINGS = [
  [41900, 1000 / 24764, 0.25], [53200, 0.006, 0.55], [55200, 2000 / 24764, 0.2], [57200, 0.006, 0.5], [62933, 0.007, 0.8],
].map(([km, halfWidth, strength]) => [km / 24764, Math.max(halfWidth, 0.006), strength]);

const THIN_RING_MAX = 10; // size of the shader array, the lists above are not longer
const THIN_RING_FRAGMENT = `
  uniform float uPlanetRadius;
  uniform vec3 uRings[${THIN_RING_MAX}]; // radius in planet radii, half width, brightness
  uniform int uCount;
  varying vec3 vPos;
  void main() {
    float r = length(vPos.xy) / uPlanetRadius;
    float alpha = 0.0;
    for (int i = 0; i < ${THIN_RING_MAX}; i++) {
      if (i >= uCount) break;
      alpha = max(alpha, uRings[i].z * (1.0 - smoothstep(0.0, uRings[i].y, abs(r - uRings[i].x))));
    }
    // dark grey as the real rings are, written in linear light because the line below encodes it
    gl_FragColor = vec4(vec3(0.12, 0.12, 0.13), alpha * 0.9);
    #include <colorspace_fragment>
  }`;

function thinRings(planetRadius, rings) {
  const outer = Math.max(...rings.map((r) => r[0] + r[1])) + 0.05;
  const inner = Math.min(...rings.map((r) => r[0] - r[1])) - 0.05;
  const flat = new THREE.Mesh(
    new THREE.RingGeometry(inner * planetRadius, outer * planetRadius, 128, 1),
    new THREE.ShaderMaterial({
      uniforms: {
        uPlanetRadius: { value: planetRadius },
        // padded to the length the shader declares
        uRings: { value: Array.from({ length: THIN_RING_MAX }, (_, i) => new THREE.Vector3(...(rings[i] ?? [0, 0, 0]))) },
        uCount: { value: rings.length },
      },
      vertexShader: RING_VERTEX,
      fragmentShader: THIN_RING_FRAGMENT,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  flat.rotation.x = -Math.PI / 2;
  const tilted = new THREE.Group();
  tilted.rotation.z = SATURN_TILT;
  tilted.add(flat);
  return tilted;
}

// A moon on a circular orbit around its planet (moons.js). The planet mesh is the parent, so the moon travels with it. It turns once per
// orbit and so shows its planet always the same side, as the real ones do; its map is turned so that longitude 0 is in the middle, the
// side that faces the planet (see stepSystem). The Earth's Moon is a picture of the first view; the maps of Jupiter's moons come after the
// first flight. An invisible sphere around it takes the clicks, like the ones of the planets.
function addMoon(planetMesh, planetRadius, moon, planetSize) {
  const scale = moonScale(moon, planetSize);
  const material = new THREE.MeshLambertMaterial({ color: 0xb4b4b4 });
  // lit like a spacecraft photo: more contrast in the craters and cracks, Io's colours a little stronger, the disc a little darker towards its
  // edge; no air, so no haze. The colours of the maps themselves are not changed (the grey ones stay grey).
  const colourMap = moon.map === "colour";
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          vec3 c = mix(vec3(lum), diffuseColor.rgb, ${colourMap ? "1.2" : "1.0"});
          diffuseColor.rgb = max((c - 0.1) * 1.22 + 0.1, 0.0);
        }`
      )
      .replace(
        "#include <opaque_fragment>",
        `{
          float mu = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
          outgoingLight *= mix(0.72, 1.0, pow(mu, 0.35));
        }
        #include <opaque_fragment>`
      );
  };
  const setMap = (map) => {
    map.colorSpace = THREE.SRGBColorSpace;
    material.map = map;
    material.color.set(0xffffff);
    material.needsUpdate = true;
  };
  if (moon.id === "Moon") setMap(textureLoader.load(moon.texture));
  else lateTexture(moon.texture, (texture, upload) => (setMap(texture), upload()));
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(planetRadius * scale.size, 32, 24), material);
  mesh.userData.moon = moon.id;
  const moonLabel = labelSprite(moonName(moon.id, "en")); // the language of the page is set later, with the names of the planets
  moonLabel.userData.minor = true; // gives way to the name of a planet (declutterLabels)
  mesh.userData.label = moonLabel; // kept for the language switch, see updateSolarLabels
  mesh.add(moonLabel);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(planetRadius * scale.size, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  mesh.add(hit);
  planetMesh.add(mesh);
  return { id: moon.id, data: moon, mesh, hit, years: scale.years, orbit: scale.orbit, real: scale.real, distance: planetRadius * scale.orbit };
}

const artUniform = { value: 0 }; // 0 schematic, 1 artistic

// Earth is the one planet we have real pictures of, so it gets its own shader that uses them:
//  - the day map (land, ocean colour, sea ice) as the colour, without any baked in shadows,
//  - NASA's shaded topography map for the relief. That map is the same land surface with the
//    mountains shaded by a light from the north west. Dividing it by the day map takes the colour
//    out and leaves only that shading, which tells how much a slope tilts towards the north west.
//    The shader tilts the surface normal that way, so mountains catch the light of the Sun from
//    any side. It is an approximation of the relief, not a height map: NASA's small maps do not
//    include one.
//  - a water mask found from the blue of the ocean in the day map, for the glint of the Sun,
//  - the night lights, which show on the side facing away from the Sun,
//  - a blue glow at the edge: Earth's air is real, no guess needed.
const EARTH_VERTEX = `
  varying vec2 vUv;
  varying vec3 vObj;
  varying vec3 vN;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vObj = normalize(position);
    vN = normalize(mat3(modelMatrix) * normal); // the groups are only moved, never rotated
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;
const EARTH_FRAGMENT = `
  uniform sampler2D uDay;
  uniform sampler2D uTopo;
  uniform sampler2D uLights;
  uniform sampler2D uClouds;
  uniform float uCloudRot;   // how far the clouds have drifted over the ground, in radians
  uniform float uSpin;       // how far the ground has turned, in radians
  uniform vec3 uLightDir;
  varying vec2 vUv;
  varying vec3 vObj;
  varying vec3 vN;
  varying vec3 vWorld;

  void main() {
    // The ground turns eastward, so the map is read a bit further west at the same spot of the sphere.
    vec2 uvg = vec2(vUv.x - uSpin / 6.2831853, vUv.y);
    vec3 day = texture2D(uDay, uvg).rgb;
    vec3 topo = texture2D(uTopo, uvg).rgb;
    vec3 lum = vec3(0.3, 0.59, 0.11);

    // Water: the ocean is bluer than the land and the ice.
    float water = smoothstep(0.004, 0.03, day.b - max(day.r, day.g));

    // Relief, only on land. Shade is 1 on flat ground, above 1 on slopes facing the north west.
    float shade = dot(topo, lum) / max(dot(day, lum), 0.02);
    float slope = clamp(shade - 1.0, -0.7, 0.7) * (1.0 - water);
    vec3 n = normalize(vObj);
    vec3 east = normalize(vec3(n.z, 0.0, -n.x) + vec3(1e-5));
    vec3 north = normalize(vec3(0.0, 1.0, 0.0) - n * n.y + vec3(1e-5));
    vec3 northWest = normalize(north - east);
    vec3 N = normalize(vN);
    vec3 relief = normalize(N + 1.1 * slope * northWest);

    vec3 L = normalize(uLightDir);
    vec3 V = normalize(cameraPosition - vWorld);
    float sunUp = dot(N, L); // 1 when the Sun is overhead, 0 on the terminator, negative at night

    // a soft edge between day and night (the air scatters the light past the terminator), as in photos from space
    float diffuse = smoothstep(-0.02, 0.34, dot(relief, L)) * clamp(dot(relief, L) * 0.6 + 0.62, 0.0, 1.0);

    // Cloud shadows. A cloud shades the ground a little way away from the Sun, so the clouds are
    // looked up a small step towards the Sun. The cloud sphere has turned by uCloudRot, the map
    // is read with the same turn, otherwise shadow and cloud would drift apart.
    vec2 towardsSun = vec2(dot(L, east), dot(L, north));
    vec2 shadowUv = vec2(uvg.x - uCloudRot / 6.2831853, uvg.y) + vec2(towardsSun.x * 0.004, towardsSun.y * 0.008);
    float shadow = texture2D(uClouds, shadowUv).g;

    vec3 colour = day * (0.03 + 1.15 * diffuse);
    colour *= 1.0 - 0.42 * shadow * smoothstep(0.0, 0.3, sunUp);
    // the warm twilight band along the terminator (sunlight through a long stretch of air)
    colour += vec3(0.95, 0.45, 0.18) * exp(-pow((sunUp - 0.03) / 0.08, 2.0)) * dot(day, lum) * 0.55;

    // Glint of the Sun on the sea. The smooth sea uses the plain normal, not the relief.
    vec3 H = normalize(L + V);
    float facing = clamp(sunUp, 0.0, 1.0);
    float glint = pow(max(dot(N, H), 0.0), 160.0) * 0.9 + pow(max(dot(N, H), 0.0), 20.0) * 0.06;
    colour += vec3(1.0, 0.95, 0.85) * glint * water * step(0.0, sunUp) * (0.3 + 0.7 * facing);

    // Water turns into a mirror when seen at a flat angle (Fresnel). Near the edge of the globe the
    // sea therefore shows the pale blue sky instead of its own dark blue.
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
    colour += vec3(0.40, 0.62, 0.95) * fresnel * water * (0.1 + 0.9 * clamp(sunUp + 0.3, 0.0, 1.0)) * 0.7;

    // Night lights on the dark side.
    float night = 1.0 - smoothstep(-0.12, 0.1, sunUp);
    colour += texture2D(uLights, uvg).rgb * night * 1.3;

    // Blue glow of the air at the edge, stronger on the lit side.
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    colour += vec3(0.25, 0.5, 1.0) * rim * (0.15 + 0.85 * clamp(sunUp + 0.25, 0.0, 1.0)) * 0.7;

    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
  }`;

function earthMaterial() {
  const load = (file, srgb = true) => {
    const map = textureLoader.load(file);
    if (srgb) map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping; // the maps are read past their seam while the ground turns
    return map;
  };
  return new THREE.ShaderMaterial({
    uniforms: {
      uSpin: { value: 0 },
      uDay: { value: load("textures/earth_day.jpg") },
      uTopo: { value: load("textures/earth.jpg") },
      uLights: { value: load("textures/earth_lights.jpg") },
      uClouds: { value: load("textures/earth_clouds.jpg", false) }, // a mask, not a colour
      uCloudRot: { value: 0 },
      uLightDir: { value: new THREE.Vector3(0, 0, 1) }, // updated every frame from the orbit
    },
    vertexShader: EARTH_VERTEX,
    fragmentShader: EARTH_FRAGMENT,
  });
}

// Clouds on a sphere of their own, a little larger than Earth and see through. NASA's cloud map is
// white where there are clouds and black elsewhere, which is used as the opacity. As a separate
// sphere they can drift against the ground. They are lit by the same Sun direction as the ground,
// with a floor of light: with the plain Lambert material the clouds at the edge of the globe turned
// black on the dark side and drew a dark outline around the planet.
const CLOUD_HEIGHT = 1.012;
const CLOUD_FRAGMENT = `
  uniform sampler2D uClouds;
  uniform vec3 uLightDir;
  varying vec2 vUv;
  varying vec3 vN;
  void main() {
    float cloud = texture2D(uClouds, vUv).g;
    float sunUp = dot(normalize(vN), normalize(uLightDir));
    float light = 0.16 + 0.84 * smoothstep(-0.12, 0.45, sunUp);
    vec3 colour = vec3(0.96, 0.98, 1.0) * light;
    gl_FragColor = vec4(colour, clamp(cloud * 0.95, 0.0, 1.0));
    #include <colorspace_fragment>
  }`;
const CLOUD_VERTEX = `
  varying vec2 vUv;
  varying vec3 vN;
  void main() {
    vUv = uv;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
function addClouds(planetMesh, planetRadius) {
  const shared = planetMesh.material.uniforms; // same Sun direction and cloud map as the ground
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(planetRadius * CLOUD_HEIGHT, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: { uClouds: shared.uClouds, uLightDir: shared.uLightDir },
      vertexShader: CLOUD_VERTEX,
      fragmentShader: CLOUD_FRAGMENT,
      transparent: true,
      depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8, // never fights with the ground under it (flicker far away)
    })
  );
  planetMesh.add(clouds);
  return clouds;
}

// The haze of the air beyond the edge of the globe, a sphere drawn from the inside so that only the
// ring around the planet shows, like the corona of a star. Blue, brighter on the side of the Sun.
const ATMOSPHERE_RATIO = 1.09;
const ATMOSPHERE_FRAGMENT = `
  uniform vec3 uLightDir;
  varying vec3 vNormalView;
  varying vec3 vView;
  varying vec3 vNormalWorld;
  void main() {
    float mu = abs(dot(normalize(vNormalView), normalize(vView)));
    float b = sqrt(max(0.0, 1.0 - mu * mu)) * ${ATMOSPHERE_RATIO.toFixed(2)}; // distance from the middle, in planet radii
    if (b < 1.0) discard; // the planet covers this part
    float falloff = exp(-(b - 1.0) * 42.0);
    float sunSide = 0.2 + 0.8 * clamp(dot(normalize(vNormalWorld), normalize(uLightDir)) + 0.35, 0.0, 1.0);
    gl_FragColor = vec4(vec3(0.25, 0.5, 1.0) * falloff * sunSide * 1.1, 1.0);
    #include <colorspace_fragment>
  }`;
const ATMOSPHERE_VERTEX = `
  varying vec3 vNormalView;
  varying vec3 vView;
  varying vec3 vNormalWorld;
  void main() {
    vNormalView = normalize(normalMatrix * normal);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;
function addAtmosphere(planetMesh, planetRadius) {
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(planetRadius * ATMOSPHERE_RATIO, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: { uLightDir: planetMesh.material.uniforms.uLightDir },
      vertexShader: ATMOSPHERE_VERTEX,
      fragmentShader: ATMOSPHERE_FRAGMENT,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  planetMesh.add(shell);
  return shell;
}

// The planets of our own system that have no usable global map: Venus (a layer of cloud hides the
// ground and radar maps do not show what the eye would see), Saturn, Uranus and Neptune (nobody has
// a global picture of a gas giant that stays valid, their clouds change). They get a picture painted
// by the program, in the colours and bands that telescopes and probes show. The overall look is
// known, the fine pattern is invented, and the panel says so.
const SOLAR_LOOK_FRAGMENT = `
  uniform int uKind;        // 0 Venus, 1 Saturn, 2 Uranus, 3 Neptune
  uniform float uSeed;
  uniform vec3 uLightDir;   // from the planet towards the Sun
  uniform float uTilt;      // the tilt of the planet's axis, the same as in the vertex shader
  uniform float uRingShadow; // 1 where the planet has big rings that shade it (Saturn)
  varying vec3 vPos;
  varying vec3 vFrame;
  varying vec3 vNormal;
  varying vec3 vNormalView;
  varying vec3 vView;
  ${NOISE_GLSL}

  // How much of the Sun's light the rings of Saturn stop at a place of the planet: the ray towards the Sun
  // is followed to the plane of the rings (y = 0 in the planet's own frame), and the density of the ring
  // there is the shadow. Ring edges as in RING_FRAGMENT: C ring from 1.239, B from 1.527, the Cassini
  // Division from 1.951, A from 2.027 to 2.269, in planet radii.
  float ringShadow() {
    float c = cos(-uTilt);
    float s = sin(-uTilt);
    vec3 L = normalize(vec3(c * uLightDir.x - s * uLightDir.y, s * uLightDir.x + c * uLightDir.y, uLightDir.z));
    if (abs(L.y) < 0.002) return 0.0;
    float t = -vFrame.y / L.y;
    if (t <= 0.0) return 0.0; // the ray leaves the ring plane, nothing above or below is in the way
    vec3 H = vFrame + t * L;
    float r = length(H.xz) / length(vFrame);
    float ring = 0.2 * smoothstep(1.233, 1.245, r) * (1.0 - smoothstep(1.521, 1.533, r))
      + 0.92 * smoothstep(1.521, 1.533, r) * (1.0 - smoothstep(1.945, 1.957, r))
      + 0.04 * smoothstep(1.945, 1.957, r) * (1.0 - smoothstep(2.021, 2.033, r))
      + 0.62 * smoothstep(2.021, 2.033, r) * (1.0 - smoothstep(2.263, 2.275, r));
    return ring;
  }

  void main() {
    vec3 n = normalize(vPos);
    vec3 p = n * 3.0 + seedOffset(uSeed);
    float lat = n.y;
    vec3 base;
    // only the part of this planet is compiled (KIND, a define of the material): one shader with all four took seconds to translate
    #if KIND == 0
    {
      // Venus as the ultraviolet pictures of probes show it: cream white cloud with streaks that the
      // wind stretches along the latitude, peach orange patches near the equator, and a swirl at the
      // poles. The overall look is known, the exact pattern is invented.
      vec3 q = n * 2.0 + seedOffset(uSeed);
      float warp = fbm(q * 1.5);
      vec3 pw = vec3(n.x * 2.2 + warp * 0.9, n.y * 7.0 + warp * 1.6, n.z * 2.2 - warp * 0.9) + seedOffset(uSeed * 1.7);
      float streaks = fbm(pw);
      float fine = fbm(pw * 3.0 + 7.0);
      float patches = fbm(n * 1.6 + warp * 0.8 + seedOffset(uSeed * 3.1));
      patches *= 1.0 - 0.5 * smoothstep(0.3, 0.9, abs(lat));
      vec3 cream = vec3(0.93, 0.89, 0.80);
      vec3 white = vec3(0.98, 0.97, 0.95);
      vec3 orange = vec3(0.93, 0.62, 0.40);
      float finer = fbm(pw * 7.0 + 3.0);
      base = mix(cream, white, smoothstep(0.38, 0.6, streaks));
      base = mix(base, orange, smoothstep(0.36, 0.6, patches) * (0.5 + 0.5 * smoothstep(0.3, 0.65, streaks)) * 0.95);
      // thin dark and bright filaments, stretched with the wind, give the cloud its fine structure
      base *= 0.8 + 0.4 * fine;
      base = mix(base, white, smoothstep(0.55, 0.75, finer) * 0.45);
      base = mix(base, orange * 0.9, smoothstep(0.6, 0.8, 1.0 - finer) * 0.18 * smoothstep(0.3, 0.6, patches));
      float r = 1.0 - abs(lat); // distance from the pole
      float spiral = sin(atan(n.z, n.x) * 2.0 + r * 16.0 + warp * 3.0);
      base = mix(base, mix(cream, white, 0.5 + 0.5 * spiral), smoothstep(0.35, 0.05, r) * 0.7);
    }
    #elif KIND == 1
    {
      // Saturn as the Cassini pictures show it: cream and tan bands, orange brown belts with wavy edges,
      // and a bluish grey north. The band edges are pushed sideways by noise, which gives the wavy look.
      // No regular stripes: a few broad zones, soft at the edges, with cloud mottling inside them.
      float wob = fbm(vec3(p.x * 0.8, p.y * 0.3, p.z * 0.8));
      float latW = lat + 0.12 * (wob - 0.5);
      float soft = fbm(vec3(n.x * 1.4, n.y * 3.2 + wob * 0.8, n.z * 1.4) + seedOffset(uSeed));
      float mott = fbm(vec3(p.x * 1.6, p.y * 6.0, p.z * 1.6) + 5.0);
      vec3 cream = vec3(0.94, 0.87, 0.70);
      vec3 tan = vec3(0.76, 0.60, 0.42);
      vec3 brown = vec3(0.70, 0.40, 0.20);
      vec3 grey = vec3(0.55, 0.59, 0.64);
      base = mix(tan, cream, smoothstep(0.3, 0.7, soft));
      float brownZone = exp(-pow((latW - 0.05) / 0.34, 2.0));
      base = mix(base, brown, clamp(brownZone * (0.5 + 1.1 * mott), 0.0, 0.95));
      base = mix(base, grey, smoothstep(0.5, 0.85, latW) * 0.7 + smoothstep(0.8, 0.97, -latW) * 0.35);
      float grain = fbm(vec3(p.x * 3.0, p.y * 16.0, p.z * 3.0) + 9.0);
      base *= 0.92 + 0.16 * grain;
      // many narrow bands of low contrast, as in the Cassini pictures (butterscotch and cream), pushed sideways by the same wobble
      float narrow = sin(latW * 46.0 + 3.0 * wob) * 0.5 + 0.5;
      float narrow2 = sin(latW * 83.0 + 5.0 * wob + 1.3) * 0.5 + 0.5;
      base *= 0.9 + 0.1 * narrow + 0.06 * narrow2;
      base = mix(base, vec3(dot(base, vec3(0.3, 0.55, 0.15))) * vec3(1.06, 0.97, 0.78), 0.25); // a more golden, less grey tone
      // the hexagon round the north pole (a six sided jet stream, from about 78 degrees north): a darker, bluer cap with a thin bright edge
      float ang = atan(n.z, n.x);
      float hexR = 0.2 * 0.8660254 / cos(mod(ang, 1.0471976) - 0.5235988);
      float dh = length(n.xz) - hexR * 1.04;
      float cap = smoothstep(0.02, -0.02, dh) * smoothstep(0.55, 0.9, n.y);
      base = mix(base, vec3(0.50, 0.55, 0.60), cap * 0.55);
      base = mix(base, vec3(0.97, 0.9, 0.74), exp(-pow(dh / 0.012, 2.0)) * 0.35 * smoothstep(0.7, 0.95, n.y));
    }
    #elif KIND == 2
    {
      // Uranus: turquoise with soft, darker teal bands. Real Uranus is much
      // plainer from space (the bands only show in processed pictures), so this is an artistic look.
      float wob = fbm(vec3(p.x * 0.8, p.y * 0.3, p.z * 0.8));
      float soft = fbm(vec3(n.x * 1.4, n.y * 4.0 + wob * 0.8, n.z * 1.4) + seedOffset(uSeed));
      // The sine gives the loose band order, the noise breaks it up so no even stripes appear.
      float v = 0.3 * (0.5 + 0.5 * sin((lat * 4.0 + 2.2 * wob) * 3.0)) + 0.7 * smoothstep(0.25, 0.75, soft);
      vec3 light = vec3(0.64, 0.90, 0.92);
      vec3 teal = vec3(0.30, 0.68, 0.74);
      vec3 deep = vec3(0.16, 0.46, 0.58);
      base = mix(teal, light, v);
      base = mix(base, deep, smoothstep(0.5, 0.95, 1.0 - v) * 0.45);
      base = mix(base, light, smoothstep(0.7, 0.95, lat) * 0.5);
      float grain = fbm(vec3(p.x * 3.0, p.y * 14.0, p.z * 3.0) + 9.0);
      base *= 0.93 + 0.14 * grain;
      // Voyager 2 saw a nearly plain, pale cyan ball: the bands above are kept only as a faint trace, and the pole a little brighter
      base = mix(vec3(0.55, 0.84, 0.88), base, 0.45);
    }
    #else
    {
      // Neptune as Voyager 2 saw it: saturated royal blue, very soft faint bands, a bright band in the
      // north, one big dark oval with bright streaks of high cloud beside it. The pattern is invented.
      float wob = fbm(vec3(p.x * 0.8, p.y * 0.3, p.z * 0.8));
      float soft = fbm(vec3(n.x * 1.4, n.y * 4.0 + wob * 0.8, n.z * 1.4) + seedOffset(uSeed));
      float v = 0.25 * (0.5 + 0.5 * sin((lat * 5.0 + 1.5 * wob) * 3.0)) + 0.75 * smoothstep(0.25, 0.75, soft);
      vec3 royal = vec3(0.20, 0.36, 0.88);
      vec3 pale = vec3(0.36, 0.55, 0.97);
      vec3 deep = vec3(0.11, 0.22, 0.68);
      base = mix(royal, pale, v * 0.7);
      base = mix(base, deep, smoothstep(0.55, 0.95, 1.0 - v) * 0.35);
      base = mix(base, pale, exp(-pow((lat - 0.62) / 0.1, 2.0)) * 0.35); // the bright band in the north
      float grain = fbm(vec3(p.x * 3.0, p.y * 14.0, p.z * 3.0) + 9.0);
      base *= 0.95 + 0.1 * grain;
      float lon = atan(n.z, n.x);
      // The oval is at one longitude of the planet and travels round with the spin (16.1 hours).
      float dLon = mod(lon - 2.1 + 3.14159, 6.28318) - 3.14159;
      float lat0 = 0.3; // the close-up camera looks from about 35 degrees above the equator, so this lands in the middle of the disc
      // the dark oval, wider than high
      float spot = smoothstep(1.0, 0.35, length(vec2(dLon / 0.42, (lat - lat0) / 0.15)));
      base = mix(base, vec3(0.06, 0.13, 0.45), spot * 0.85);
      // bright, stretched cloud streaks along the lower edge of the oval and a few thin ones around it
      float breakup = 0.55 + 0.9 * noise(vec3(n.x * 6.0, n.y * 30.0, n.z * 6.0) + seedOffset(uSeed * 2.0));
      float streak1 = smoothstep(1.0, 0.2, length(vec2((dLon - 0.1) / 0.14, (lat - lat0 + 0.12) / 0.012)));
      float streak2 = smoothstep(1.0, 0.2, length(vec2((dLon + 0.3) / 0.1, (lat - lat0 + 0.18) / 0.01)));
      base = mix(base, vec3(0.88, 0.94, 1.0), clamp((streak1 + 0.7 * streak2) * breakup, 0.0, 1.0) * 0.85);
      float thin = smoothstep(0.66, 0.85, noise(vec3(n.x * 3.0, n.y * 22.0, n.z * 3.0) + seedOffset(uSeed * 3.0)));
      base = mix(base, vec3(0.7, 0.82, 1.0), thin * 0.1 * (1.0 - smoothstep(0.1, 0.7, abs(lat + 0.2))));
    }
    #endif

    float facing = dot(normalize(vNormal), normalize(uLightDir));
    float shade = uRingShadow > 0.5 ? ringShadow() : 0.0;
    float light = 0.22 + 0.78 * smoothstep(-0.05, 0.6, facing) * (1.0 - 0.85 * shade);
    // All four have a thick atmosphere, so a soft glow at the edge in their own colour is correct.
    float rim = pow(1.0 - max(dot(normalize(vNormalView), normalize(vView)), 0.0), 3.0);
    vec3 colour = base * light + base * 1.4 * rim * (0.25 + 0.75 * light) * 0.6;
    #if KIND >= 0
    {
      // Venus, Saturn, Uranus and Neptune lit like the spacecraft photos (as JUPITER_FRAGMENT): more contrast, a soft edge between day and night,
      // the disc darker towards its edge and only a thin haze there (warm for Saturn, cyan for Uranus, blue for Neptune), the shadow of the
      // rings kept
      vec3 c = mix(vec3(dot(base, vec3(0.3, 0.55, 0.15))), base, KIND == 1 ? 0.95 : (KIND == 0 ? 1.0 : 1.1));
      c = clamp((c - 0.45) * (KIND == 1 ? 1.22 : (KIND == 0 ? 1.1 : 1.12)) + 0.45, 0.0, 1.0);
      #if KIND == 0
      // the cloud deck of Venus is pale yellow cream with visible streaks, not white: darker and yellower, more contrast to show the streaks
      c = clamp((c * vec3(0.86, 0.78, 0.6) - 0.5) * 1.3 + 0.5, 0.0, 1.0);
      #endif
      float mu2 = max(dot(normalize(vNormalView), normalize(vView)), 0.0);
      float soft2 = smoothstep(-0.06, 0.35, facing);
      float lit2 = mix(soft2 * 0.3, pow(max(facing, 0.0), 0.85) * 1.25, smoothstep(0.0, 0.3, facing)) * pow(mu2, 0.4) * (1.0 - 0.85 * shade);
      colour = c * lit2 + (KIND == 0 ? vec3(1.0, 0.95, 0.82) : (KIND == 1 ? vec3(1.0, 0.92, 0.78) : (KIND == 2 ? vec3(0.62, 0.95, 1.0) : vec3(0.38, 0.58, 1.0)))) * pow(1.0 - mu2, 6.0) * smoothstep(0.0, 0.5, facing) * 0.14;
    }
    #endif
    gl_FragColor = vec4(pow(max(colour, vec3(0.0)), vec3(2.2)), 1.0); // the colours above are screen colours, see PLANET_FRAGMENT
    #include <colorspace_fragment>
  }`;

function solarLookMaterial(p) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uKind: { value: p.look },
      uSeed: { value: seedFrom(p.name) },
      uFlatten: { value: p.flatten ?? 1 },
      uTilt: { value: p.rings ? SATURN_TILT : 0 },
      uRingShadow: { value: p.rings === true ? 1 : 0 }, // only Saturn has rings that are broad enough to shade it
      uSpin: { value: 0 }, // updated every frame from the clock of the system
      uLightDir: { value: new THREE.Vector3(0, 0, 1) }, // updated every frame from the orbit
    },
    defines: { KIND: p.look },
    vertexShader: GAS_VERTEX,
    fragmentShader: SOLAR_LOOK_FRAGMENT,
  });
}

// A gas giant with a real map (Jupiter). It differs from a rocky planet in two ways: it is
// flattened at the poles because it spins so fast (the real 6.5 %), and its edge fades and glows
// because we look through a thick atmosphere there. The map itself stands still, a drifting
// texture was tried and dropped.
const GAS_VERTEX = `
  uniform float uFlatten;   // polar radius divided by equatorial radius
  uniform float uTilt;      // tilt of the planet's axis about z, the same as the one of its rings
  uniform float uSpin;      // how far the planet has turned about its own axis, in radians
  varying vec3 vPos;        // the round position in the planet's own frame, painted planets read their pattern from it
  varying vec3 vFrame;      // the same without the spin, for the shadow of the rings
  varying vec3 vNormal;
  varying vec3 vNormalView;
  varying vec3 vView;
  varying vec2 vUv;
  vec3 turn(vec3 v, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z);
  }
  void main() {
    vUv = vec2(uv.x - uSpin / 6.2831853, uv.y); // a map turns eastward with the planet, it is read further west
    // Everything is done in the planet's own frame (axis up), then turned into the tilted one. That way
    // the bands and the flattening stay parallel to the rings.
    vec3 q = turn(position, -uTilt);
    vFrame = q;
    // The planet spins about its axis (up in this frame). The pattern is what turns, the shape and the
    // light stay, so the pattern is read from a point turned back by the spin.
    float cs = cos(-uSpin);
    float sn = sin(-uSpin);
    vPos = vec3(cs * q.x + sn * q.z, q.y, -sn * q.x + cs * q.z);
    vec3 pos = turn(vec3(q.x, q.y * uFlatten, q.z), uTilt);
    // The normal of a squashed sphere leans away from the axis, so the light follows the new shape.
    vec3 qn = turn(normal, -uTilt);
    vec3 n = turn(normalize(vec3(qn.x, qn.y / uFlatten, qn.z)), uTilt);
    vNormal = normalize(mat3(modelMatrix) * n);
    vNormalView = normalize(normalMatrix * n);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;

const GAS_FRAGMENT = `
  uniform sampler2D uMap;
  uniform vec3 uLightDir;
  uniform vec3 uHaze;       // colour of the glow at the edge
  uniform float uPhoto;     // 1: Jupiter, lit like a spacecraft photo (as JUPITER_FRAGMENT); 0: the others as before
  varying vec3 vNormal;
  varying vec3 vNormalView;
  varying vec3 vView;
  varying vec2 vUv;
  void main() {
    vec3 map = texture2D(uMap, vUv).rgb;

    vec3 n = normalize(vNormal);
    float facing = dot(n, normalize(uLightDir));
    float light = 0.2 + 0.8 * smoothstep(-0.05, 0.6, facing);
    float mu = max(dot(normalize(vNormalView), normalize(vView)), 0.0);
    float darkening = mix(0.55, 1.0, pow(mu, 0.5));   // the edge shows higher, thinner cloud
    float rim = pow(1.0 - mu, 3.0);
    vec3 colour = map * light * darkening + uHaze * rim * (0.25 + 0.75 * light) * 0.5;
    if (uPhoto > 0.5) {
      vec3 c = pow(map, vec3(1.0 / 2.2));                                   // the same steps as JUPITER_FRAGMENT, on the colours of the picture
      c = pow(c, vec3(1.35));
      c = mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 1.35);
      c = mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 0.9) * vec3(1.0, 0.95, 0.86);
      c = clamp((c - 0.45) * 1.3 + 0.45, 0.0, 1.0);
      float soft = smoothstep(-0.06, 0.35, facing);
      float shade = mix(soft * 0.3, pow(max(facing, 0.0), 0.85) * 1.3, smoothstep(0.0, 0.3, facing)) * pow(mu, 0.45);
      colour = pow(c * shade, vec3(2.2));
    }
    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
  }`;

function gasMaterial(p) {
  const map = lateTexture(
    p.texture,
    (texture, upload) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping; // the map is read past its seam while the planet turns
      upload();
      material.uniforms.uMap.value = texture;
    },
    p.color
  );
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uFlatten: { value: p.flatten },
      uTilt: { value: 0 },
      uSpin: { value: 0 }, // updated every frame from the clock of the system
      uLightDir: { value: new THREE.Vector3(0, 0, 1) }, // updated every frame from the orbit
      uHaze: { value: new THREE.Color(0xd9b38c).convertSRGBToLinear() },
      uPhoto: { value: p.name === "Jupiter" ? 1 : 0 },
    },
    vertexShader: GAS_VERTEX,
    fragmentShader: GAS_FRAGMENT,
  });
  return material;
}

// Planets whose invented look was chosen by hand instead of by temperature and name: the kind of
// world as numbered in PLANET_FRAGMENT (5 is the dusty ice world).
const FORCED_LOOK = { "Teegarden's Star b": 5, "Teegarden's Star c": 5 };

// The painted surfaces of the invented exoplanet looks (textures/rock, mini, neptune and gas, listed in textures/surfaces.json, made by
// src/build_surface_textures.py from pictures that the owner of the project makes from real maps with an AI image tool, and invented like
// the rest of the artistic look). A planet gets one by its name, from the pictures of its kind that fit its temperature (the rules "kalt" and
// "warm" in the list). The picture loads late and is shared; until it is there the patterns of the shader show.
const rockPlaceholder = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
rockPlaceholder.needsUpdate = true;
const rockCache = new Map(); // file -> { texture, users: [functions that take the texture] }
let surfaceList = null; // textures/surfaces.json, once it has come
const surfaceWaiting = [];
fetch("textures/surfaces.json")
  .then((r) => (r.ok ? r.json() : {}))
  .catch(() => ({}))
  .then((list) => {
    surfaceList = list;
    for (const [material, p] of surfaceWaiting.splice(0)) rockSurface(material, p);
  });
const SURFACE_KIND = { rocky: "rock", miniNeptune: "mini", neptune: "neptune", gasGiant: "gas", unknown: "rock" };
// One picture, loaded once and given to every planet that uses it: use(texture) is called when it is there (at once when it already is).
function sharedSurface(file, use) {
  let entry = rockCache.get(file);
  if (!entry) {
    entry = { texture: null, users: [] };
    rockCache.set(file, entry);
    const both = file.includes("/detail/"); // the ground pictures tile in both directions
    lateTexture(
      file,
      (texture, upload) => {
        texture.colorSpace = both ? THREE.NoColorSpace : THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        if (both) texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = 4;
        upload();
        entry.texture = texture;
        for (const fn of entry.users.splice(0)) fn(texture);
      },
      0x808080
    );
  }
  if (entry.texture) use(entry.texture);
  else entry.users.push(use);
}
function rockSurface(material, p) {
  if (!surfaceList) return void surfaceWaiting.push([material, p]);
  const cold = p.temp > 0 && p.temp < 230;
  const hash = [...p.name].reduce((h, c) => (h * 131 + c.charCodeAt(0)) >>> 0, 7);
  const pick = (kind, seed) => {
    const pool = (surfaceList[kind] ?? []).filter((e) => !e.t.includes(cold ? "warm" : "kalt"));
    return pool.length ? `textures/${pool[(hash * seed) % pool.length].f}` : null;
  };
  const kind = SURFACE_KIND[p.type] ?? "rock";
  const map = pick(kind, 1);
  if (map) sharedSurface(map, (texture) => ((material.uniforms.uRock.value = texture), (material.uniforms.uRockOn.value = 1)));
  const ground = kind === "rock" ? pick("detail", 7) : null; // the close-up ground only for the rocky planets
  if (ground) sharedSurface(ground, (texture) => ((material.uniforms.uDetail.value = texture), (material.uniforms.uDetailOn.value = 1)));
}

function planetMaterial(p) {
  if (p.earth) return earthMaterial();
  if (p.flatten && p.texture) return gasMaterial(p);
  if (p.look !== undefined) return solarLookMaterial(p);
  if (p.type) {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uType: { value: p.type === "unknown" ? 4 : PLANET_TYPES.indexOf(p.type) },
        uTemp: { value: p.temp ?? 0 },
        uAtmosphere: { value: ["miniNeptune", "neptune", "gasGiant"].includes(p.type) ? 1 : 0 },
        uArt: artUniform, // one shared object, so the switch changes every planet at once
        uSeed: { value: seedFrom(p.name) },
        uForce: { value: FORCED_LOOK[p.name] ?? -1 },
        uRock: { value: rockPlaceholder },
        uRockOn: { value: 0 },
        uDetail: { value: rockPlaceholder },
        uDetailOn: { value: 0 },
        uLightDir: { value: new THREE.Vector3(0, 0, 1) }, // updated every frame from the orbit
      },
      vertexShader: PLANET_VERTEX,
      fragmentShader: PLANET_FRAGMENT,
    });
    rockSurface(material, p); // every kind with a list of pictures gets one, see SURFACE_KIND
    return material;
  }
  // The plain planets of our own system are lit by the Sun like the textured ones, so they show a
  // day and a night side instead of a flat disc.
  if (!p.texture) return new THREE.MeshLambertMaterial({ color: p.color });
  const map = lateTexture(
    p.texture,
    (texture, upload) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping; // the spin moves the map sideways through texture.offset
      upload();
      material.map = texture;
      if (material.bumpMap) material.bumpMap = texture;
    },
    p.color
  );
  // Relief for Mercury: the brightness of the map is used as a height guess, so craters and ridges
  // catch the light. It is not a measured height map (the map has enhanced colours), see README.
  const material = new THREE.MeshLambertMaterial(p.bump ? { map, bumpMap: map, bumpScale: p.bump } : { map });
  if (p.dwarf) {
    // Ceres and Pluto as the Dawn and New Horizons pictures show them: more contrast in the craters, ridges and the bright patches, the disc
    // a little darker towards its edge. Pluto has a thin blue haze of nitrogen and soot particles above its limb (NASA, New Horizons); Ceres
    // has no air. The grey maps keep their colours.
    const haze = p.name === "Pluto" ? "vec3(0.35, 0.55, 0.95) * pow(1.0 - mu, 5.0) * 0.28" : "vec3(0.0)";
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          {
            float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            vec3 c = mix(vec3(lum), diffuseColor.rgb, 1.0);
            diffuseColor.rgb = max((c - 0.1) * 1.25 + 0.1, 0.0);
          }`
        )
        .replace(
          "#include <opaque_fragment>",
          `{
            float mu = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
            float lit = clamp(dot(outgoingLight, vec3(0.3333)) * 1.4, 0.0, 1.0);
            outgoingLight *= mix(0.72, 1.0, pow(mu, 0.35));
            outgoingLight += ${haze} * lit;
          }
          #include <opaque_fragment>`
        );
    };
  }
  if (p.name === "Mercury") {
    // Mercury as the MESSENGER pictures show it: grey with a brown tint, more contrast in the craters and rays, the disc darker towards its
    // edge; no air, so no haze and a sharp line between day and night (NASA)
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          {
            float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            vec3 c = mix(vec3(lum), diffuseColor.rgb, 0.85) * vec3(1.04, 1.0, 0.94);
            diffuseColor.rgb = max((c - 0.1) * 1.25 + 0.1, 0.0);
          }`
        )
        .replace(
          "#include <opaque_fragment>",
          `{
            float mu = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
            outgoingLight *= mix(0.7, 1.0, pow(mu, 0.35));
          }
          #include <opaque_fragment>`
        );
    };
  }
  if (p.name === "Mars") {
    // Mars as the spacecraft photos show it: butterscotch and orange, the dark rock and the pale dust a little stronger, the disc
    // darker towards its edge, and a thin haze of dust in the air at the limb (NASA)
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          {
            float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            vec3 c = mix(vec3(lum), diffuseColor.rgb, 1.12) * vec3(1.06, 1.0, 0.9);
            diffuseColor.rgb = max((c - 0.12) * 1.18 + 0.12, 0.0);
          }`
        )
        .replace(
          "#include <opaque_fragment>",
          `{
            float mu = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
            float lit = clamp(dot(outgoingLight, vec3(0.3333)) * 1.4, 0.0, 1.0);
            outgoingLight *= mix(0.6, 1.0, pow(mu, 0.45));
            outgoingLight += vec3(0.62, 0.36, 0.2) * pow(1.0 - mu, 4.0) * lit * 0.22;
          }
          #include <opaque_fragment>`
        );
    };
  }
  return material;
}
scene.add(new THREE.AmbientLight(0xffffff, 0.7)); // keeps the night side from turning fully black, and the small planets of the overview readable

// Orbit lines and the green zone are drawn across the whole picture, which is help on a map and clutter during a
// flight. One uniform carries how much of them is shown: 0 while the ship flies, 1 otherwise, see stepSoft.
const SOFT_FADE = { value: 1 };

// The orbit lines are thin and soft: they fade with the distance from the camera, so the ones far away do not
// weigh as much as the ones near, and they are drawn as light (additive), not as a solid line.
const ORBIT_SHOW = { value: 0 };
const visitorLines = []; // the paths of comets, asteroids and probes
const lineShow = { intro: 0, flight: 1 };
function stepLines(dt) {
  const flying = !!pathJump || softWanted === 0;
  lineShow.flight = THREE.MathUtils.clamp(lineShow.flight + (flying ? -dt / 0.6 : dt / 1.2), 0, 1);
  const show = lineShow.intro * lineShow.flight;
  ORBIT_SHOW.value = show;
  for (const line of visitorLines) line.material.opacity = 0.4 * show;
  bloomPass.strength = 0.3 * lineShow.flight; // no glow on the way
  STAR_CALM.value = lineShow.flight;
  if (pathJump && pathList[pathIndex]?.fly.id === "andromeda") skyVeil(0.999, 3); // our own Milky Way's picture goes on the way out
}
// The tour of the habitable worlds, at each stop: 1. the look over the whole system, 2. a slow zoom to the planet, 3. a slow turn round it for as
// long as the story is read (at least TOUR_ORBIT_MIN seconds), 4. back out to the look over the system, where it stays. A touch, a scroll, an
// arrow or the end of the tour stops it; a visitor who asked for less motion gets the still look over the system only.
const TOUR_HOLD = 6, TOUR_HOLD_SAME = 3; // seconds of the look over the system (shorter when the stop is in the same system as the one before)
const TOUR_ZOOM_MS = 12000, TOUR_OUT_MS = 8000;
const TOUR_ORBIT_MIN = 25, TOUR_ORBIT_MAX = 240, TOUR_ORBIT_RATE = 0.02; // seconds, seconds, radians per second (about 1.1 degrees)
let tourAnim = null; // { phase: wait | hold | zoom | orbit | out, at, last, hold }
function stepTourAnim(now) {
  const a = tourAnim;
  if (!a) return;
  if (tourBar.hidden || trip) return void (tourAnim = null);
  if (a.phase === "wait") {
    if (flight) return;
    a.phase = "hold";
    a.at = now;
  } else if (a.phase === "hold") {
    if (flight || now - a.at < a.hold) return;
    enterCloseup();
    updateCloseupButton();
    if (flight) flight.ms = TOUR_ZOOM_MS;
    a.phase = "zoom";
  } else if (a.phase === "zoom") {
    if (flight) return;
    a.phase = "orbit";
    a.at = a.last = now;
  } else if (a.phase === "orbit") {
    const dt = Math.min(now - a.last, 0.1);
    a.last = now;
    const offset = camera.position.clone().sub(controls.target).applyAxisAngle(camera.up, TOUR_ORBIT_RATE * dt);
    camera.position.copy(controls.target).add(offset);
    camera.lookAt(controls.target);
    const t = now - a.at;
    if (t > TOUR_ORBIT_MAX || (t > TOUR_ORBIT_MIN && !playing && !isReading())) {
      leaveCloseup();
      flyTo(current);
      updateCloseupButton();
      if (flight) flight.ms = TOUR_OUT_MS;
      a.phase = "out";
    }
  } else if (a.phase === "out" && !flight) tourAnim = null;
}
for (const type of ["pointerdown", "wheel"]) renderer.domElement.addEventListener(type, () => (tourAnim = null), { passive: true });
// While the size and the distances are told, the tour shows the system for a moment to true scale (the planet a tiny dot, the distances huge), and
// goes back to our usual drawing when the next paragraph begins. It is made quietly: the story and the voice go on.
function peekStart() {
  if (peekReal || REDUCED_MOTION || realScale || !tourAnim || tourBar.hidden || !lastStory || trip) return;
  const { star, planet } = lastStory;
  peekReal = { star, planet, zone: zoneOn };
  tourAnim = { phase: "peek" };
  zoneOn = false; // the green zone is not drawn in the true-scale look: it would cover the star and the planets
  setRealScale(true);
  showSystem(star, planet, true);
  // farther away than the usual view, so that the outermost orbit and its planet are on the screen also of a narrow phone
  if (activeExo) startFlight(() => toMapPosition(star, new THREE.Vector3()), activeExo.viewDistance * 2, viewDirectionOf(activeExo));
  habCards.tag(UI[lang].peekReal ?? ({ de: "Echter Maßstab", ja: "実寸スケール", bg: "Истински мащаб" }[lang] ?? "True scale"));
}
function peekEnd(resume) {
  if (!peekReal) return;
  const { star, planet, zone } = peekReal;
  peekReal = null;
  zoneOn = zone;
  habCards.tag(null);
  if (!realScale) return; // the visitor switched it off by hand
  setRealScale(false);
  showSystem(star, planet, true);
  if (resume && !tourBar.hidden && !REDUCED_MOTION) tourAnim = { phase: "wait", hold: 2 };
}
// A very slight turn to the left at some stops of the trail, three seconds after arriving: the camera goes a little way round what it looks
// at, softly. A touch, a flight or the way to the next stop ends it.
const DRIFT_STOPS = new Set(["proxima-cen-b", "titan-huygens", "dart-impact", "halley", "m87-black-hole", "crab-nebula", "betelgeuse-dimming", "io-volcanoes", "pluto-heart"]);
// and at some a very slight move forward, towards what is looked at (Proxima b has both)
const CREEP_STOPS = new Set(["pds-70-b", "proxima-cen-b", "trappist-1", "51-peg-b"]);
// It goes on slowly until the next touch, scroll, flight or step of the trail. It starts softly (DRIFT_EASE), the turn stays at DRIFT_RATE radians
// per second and the move forward at CREEP_RATE of the distance per second, but it never gets closer than CREEP_FLOOR of the first distance.
const DRIFT_RATE = 0.025, CREEP_RATE = 0.012, CREEP_FLOOR = 0.45, DRIFT_EASE = 3;
const driftFor = (id, wait) => (!REDUCED_MOTION && (DRIFT_STOPS.has(id) || CREEP_STOPS.has(id)) ? { from: performance.now() / 1000 + wait, done: 0, last: 0, far: 0, turn: DRIFT_STOPS.has(id), creep: CREEP_STOPS.has(id) } : null);
let drift = null; // { from: when it begins, last: the time of the last step, far: the first distance }
function stepDrift(now) {
  if (!drift || now < drift.from) return;
  if (pathJump || pathBar.hidden) return void (drift = null);
  if (flight) return void (drift.far = 0, drift.last = 0); // a flight of the stop's own scenes: go on after it, from where it ends
  const dt = drift.last ? Math.min(now - drift.last, 0.1) : 0;
  drift.last = now;
  const ease = THREE.MathUtils.smootherstep(now - drift.from, 0, DRIFT_EASE);
  const offset = camera.position.clone().sub(controls.target);
  if (!drift.far) drift.far = offset.length();
  if (drift.turn) offset.applyAxisAngle(camera.up, -DRIFT_RATE * ease * dt);
  if (drift.creep) offset.setLength(Math.max(offset.length() * (1 - CREEP_RATE * ease * dt), drift.far * CREEP_FLOOR));
  camera.position.copy(controls.target).add(offset);
  camera.lookAt(controls.target);
}
for (const type of ["pointerdown", "wheel"]) renderer.domElement.addEventListener(type, () => (drift = null), { passive: true });
const orbitLineMaterial = new THREE.ShaderMaterial({
  uniforms: { uFade: SOFT_FADE, uShow: ORBIT_SHOW, uAway: { value: 1 } },
  vertexShader: `
    varying float vDistance;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vDistance = length(mv.xyz);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform float uFade;
    uniform float uShow;
    uniform float uAway; // 0 close to a planet, 1 in the view of the system
    varying float vDistance;
    void main() {
      float a = 0.22 * clamp(2.0 / vDistance, 0.3, 1.0) * uFade * uShow * uAway;
      if (a < 0.002) discard;
      gl_FragColor = vec4(vec3(0.8, 0.85, 1.0), a);
      #include <colorspace_fragment>
    }`,
  transparent: true,
  depthWrite: false,
});

// One builder for every system view: central star, orbit rings, planets with name labels.
// Orbit radii and sizes are already in map units, years are the real orbital periods.
// Start angles are spread out for looks, they are not the real positions of today.
function makeSystem({ starName, starColor, starRadius, planets, viewDistance }) {
  const group = new THREE.Group();
  scene.add(group);
  const starLabel = labelSprite(starName);
  group.add(starLabel);
  let starMesh = null;
  let rays = null;
  if (starRadius) {
    starMesh = starBody(starColor, starName, starRadius);
    group.add(starMesh);
    group.add(starGlow(starColor, starRadius * 7));
    rays = makeStarRays(starColor, starRadius * 9); // smaller than the Sun's: the stars of the systems are drawn big
    group.add(rays);
  }

  const bodies = planets.map((p, i) => {
    // The Solar System has the real orbits (ellipses), exoplanet systems have circles.
    const points =
      p.orbitPoints ??
      Array.from({ length: realScale ? 8193 : 129 }, (_, k) => {
        const a = (k / (realScale ? 8192 : 128)) * Math.PI * 2; // the real scale needs many corners, see planetOrbitPoints
        return new THREE.Vector3(Math.cos(a) * p.orbit, 0, Math.sin(a) * p.orbit);
      });
    let orbitLine = null;
    if (!p.orbitUnknown) {
      orbitLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), orbitLineMaterial);
      group.add(orbitLine);
    }
    // p.drawn is the size from the shared scale (explanation mode). p.size is the real radius, which the real
    // scale draws directly. Only a planet with no known radius falls back to a marker that follows the view.
    const radius = p.drawn || p.size || viewDistance * MIN_PLANET_PER_VIEW_DISTANCE;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), planetMaterial(p));
    const label = labelSprite(p.name);
    mesh.add(label);
    mesh.userData.label = label; // the close-up hides it, it would lie on top of the planet
    // An invisible, larger sphere around the planet is what a click hits. A planet can be only a few
    // pixels wide, so a click on the planet itself would be too hard to land.
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(radius, viewDistance * 0.012), 8, 6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    mesh.add(hit);
    if (p.rings) {
      const thin = { uranus: URANUS_RINGS, neptune: NEPTUNE_RINGS }[p.rings];
      const ringObject = thin ? thinRings(radius, thin) : saturnRings(radius);
      mesh.add(ringObject);
      mesh.userData.ringMaterial = ringObject.userData.material; // only Saturn's rings have one that needs the light
      mesh.userData.closeupRadii = thin ? 5 : 7; // the rings reach 2.3 radii out, the default distance would cut them off
    }
    const moons = (p.moons ?? []).map((m) => addMoon(mesh, radius, m, p.radiusEarths));
    if (moons.length) mesh.userData.closeupRadii = 5; // far enough back that the orbits of the moons fit into the picture
    const clouds = p.earth ? addClouds(mesh, radius) : null;
    if (p.earth) addAtmosphere(mesh, radius);
    group.add(mesh);
    return { ...p, mesh, hit, moons, clouds, orbitLine, start: i * 1.7 };
  });
  return { group, bodies, viewDistance, time: 0, starMesh, rays, starLabel };
}

// Time. The clock of every system counts real years of simulated time, and all periods are the
// real ones (a planet's period from the NASA table, Earth 365 days, the Moon 27.3 days). One real
// second is one simulated second, unless the user turns the speed up with the slider. At the start
// (1x) nothing visibly moves, which is what real time looks like.
const SECONDS_PER_YEAR = 365.25 * 86400;
const CLOUD_DRIFT_YEARS = 20 / 365.25; // the clouds go once round the ground in 20 days, a look and not a measured wind
let timeScale = 120; // simulated seconds per real second, the start value is one second = two minutes

// How close the camera has to be before an exoplanet system is drawn around its star.
const EXO_SHOW = 4;
// The system a running trip flies to. It is built while the ship is still on its way (buildTripTarget), so it
// grows in the window during the approach instead of appearing out of nothing at the arrival.
let tripTarget = null;

const MAX_SPIN = 0.04; // turns per second of the screen, about 14 degrees per second
// Planets only move along their orbit around the star. They do not spin on their own axis.
function stepSystem(system, dt) {
  system.time += (dt * timeScale) / SECONDS_PER_YEAR;
  if (system.belt) {
    // The belt moves on the shader, it only needs the clock of its system.
    system.belt.material.uniforms.uTime.value = system.time;
  }
  const jd = JD_AT_LOAD + system.time * 365.25; // the date in the system, only the Solar System uses it
  for (const b of system.bodies) {
    if (b.visitor) {
      mapEcliptic(b.visitor.at(jd), b.mesh.position); // a comet, an interstellar object or a spacecraft
      continue;
    }
    if (b.at) {
      mapEcliptic(b.at(jd), b.mesh.position); // a dwarf planet, where it really is
    } else if (b.elements) {
      mapEcliptic(planetPosition(b.elements, jd), b.mesh.position); // a planet of ours, where it really is
    } else {
      const a = b.start + (system.time * Math.PI * 2) / b.years;
      b.mesh.position.set(Math.cos(a) * b.orbit, 0, Math.sin(a) * b.orbit);
    }
    // The star sits in the middle of the group, so the light comes from the opposite of the position.
    b.mesh.material.uniforms?.uLightDir.value.copy(b.mesh.position).negate().normalize();
    b.mesh.userData.ringMaterial?.uniforms.uLightDir.value.copy(b.mesh.position).negate().normalize();    if (b.rotHours) {
      // The turns so far, only the fraction matters. The first time it is the true phase of the clock (the clock counts years, a year has 8766
      // hours); after that the planet turns as the clock says, but never faster than MAX_SPIN turns per second of the screen. At the speed
      // of a trip (a few days in 20 seconds) the true spin would be a blur, and nobody can follow the day and the night at that speed anyway.
      if (b.spinTurns === undefined) b.spinTurns = (system.time * 8766) / b.rotHours;
      else {
        const wanted = (dt * timeScale) / 3600 / b.rotHours;
        b.spinTurns += Math.max(-MAX_SPIN * dt, Math.min(MAX_SPIN * dt, wanted));
      }
      const turns = b.spinTurns;
      const spin = (turns - Math.floor(turns)) * Math.PI * 2;
      const uniforms = b.mesh.material.uniforms;
      if (uniforms?.uSpin) uniforms.uSpin.value = spin;
      else if (b.mesh.material.map) b.mesh.material.map.offset.x = -spin / (Math.PI * 2); // a plain textured ball
      b.spin = spin;
    }
    if (b.clouds) {
      const drift = (system.time * Math.PI * 2) / CLOUD_DRIFT_YEARS;
      b.clouds.rotation.y = drift + b.spin; // the clouds are carried along by the ground and drift on top of that
      b.mesh.material.uniforms.uCloudRot.value = drift; // the ground reads its cloud shadows with the drift alone
    }
    for (const moon of b.moons ?? []) {
      // Same clock as the planets, so the real periods of the moons (Io 1.8 days, the Moon 27 days) stay in proportion to the year. Turned
      // with its orbit, the side with longitude 0 (the middle of its map) always faces the planet.
      const m = (system.time * Math.PI * 2) / moon.years;
      moon.mesh.position.set(Math.cos(m) * moon.distance, 0, Math.sin(m) * moon.distance);
      moon.mesh.rotation.y = facingRotation(m);
    }
  }
  // Up close it is useful, from far away it is clutter around the star. The limit is small on
  // purpose: a system is only a few map units wide, and from another star, say 143 light years
  // away, its belt and labels would hang in the sky like something that belongs there.
  // The Solar System is shown from further away: the comets and the far spacecraft reach out to 4 map units.
  // In the real scale the Solar System is always there (it is the whole picture) and the other systems are not drawn (yet).
  // The system a trip is flying to is drawn whatever the distance, so it can be seen from far away.
  system.group.visible = realScale
    ? system === solar
      ? !realHome
      : system === activeExo
    : system === tripTarget || camera.position.distanceTo(system.group.position) < (system === solar ? 9 : EXO_SHOW);
  // the 3D picture of a discovery stands there in its place; some hide the Solar System of the map too (hideSolar)
  // (not while the discovery trail flies: the planets stay in view as one flies past them, until shortly before the arrival)
  if (exhibit && (system !== solar || (EXHIBITS[exhibit.name].hideSolar && !pathKeepSolar))) system.group.visible = false;
}

function planetOrbitPoints(name) {
  // In the real scale an orbit is hundreds of units long and the camera can be a few thousandths of a unit from the planet: with 128 corners
  // the line is a polygon whose sides lie several planet radii beside the planet. 8,192 corners keep the line within a fraction of a radius.
  const corners = realScale ? 8192 : 128;
  const dwarf = DWARF_ORBITS[name];
  const el = dwarf ? null : planetElements(ORBITS.planets[ELEMENT_ROW[name]], JD_AT_LOAD);
  const curve = dwarf ? orbitCurve(dwarf, corners) : orbitCurve({ a: el.a, e: el.e, i: el.I, om: el.node, w: el.peri - el.node }, corners);
  return curve.map((p) => mapEcliptic(p, new THREE.Vector3()));
}

const solar = makeSystem({
  starName: "Sun",
  starRadius: null, // the Sun already has its marker above, visible from far away too
  viewDistance: 1.5,
  planets: SOLAR_BODIES.map((p) => ({
    name: p.name,
    years: p.years,
    orbit: 0.3 * Math.sqrt(p.au),
    size: (SUN_RADIUS * p.radius) / EARTH_RADII_PER_SUN, // the real radius, used by the real scale
    drawn: drawnPlanetRadius(p.radius),
    color: p.color,
    texture: p.texture,
    bump: p.bump,
    flatten: p.flatten,
    elements: ORBITS.planets[ELEMENT_ROW[p.name]],
    at: p.dwarf ? (jd) => bodyPosition(DWARF_ORBITS[p.name], jd) : undefined, // a dwarf planet, from the elements of the Small-Body Database
    orbitPoints: planetOrbitPoints(p.name),
    rotHours: ROTATION_HOURS[p.name],
    noteKey: p.noteKey,
    look: p.look,
    earth: p.earth,
    rings: p.rings,
    moons: p.moons,
    radiusEarths: p.radius, // the moons are measured in it (moons.js)
  })),
});
solar.group.add(new THREE.PointLight(0xffffff, 3, 0, 0)); // the Sun, no falloff so all textured planets are lit

// A faint disc of dust in the plane of the planets. The Solar System does hold such a flat cloud (the
// zodiacal dust, which makes the zodiacal light), but how thick it is and its swirls are not drawn from
// data: it is a schematic mood, kept very faint and swirled with noise. It gives the flat plane of the
// orbits some depth, and the credits and README say it is schematic.
const dustDisc = new THREE.Mesh(
  new THREE.RingGeometry(0.12, 2.4, 160, 1),
  new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vPos;
      ${NOISE_GLSL}
      void main() {
        float r = length(vPos.xy);
        float angle = atan(vPos.y, vPos.x);
        // Swirled coordinates: the noise is read along spiral arms, so the dust flows around the Sun.
        vec2 swirl = vec2(cos(angle + r * 1.6), sin(angle + r * 1.6)) * r;
        float cloud = fbm(vec3(swirl * 2.2, 1.7));
        float density = smoothstep(0.12, 0.45, r) * (1.0 - smoothstep(0.5, 1.7, r));
        float alpha = density * (0.25 + 0.9 * cloud) * 0.07;
        vec3 colour = mix(vec3(1.0, 0.88, 0.7), vec3(0.8, 0.78, 0.76), smoothstep(0.2, 1.2, r));
        gl_FragColor = vec4(pow(colour, vec3(2.2)), alpha);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
);
dustDisc.rotation.x = -Math.PI / 2; // lay it into the orbit plane
solar.group.add(dustDisc);

// Visitors of the Solar System: comets, interstellar objects and spacecraft (JPL data, see ORBITS). Each one is
// a small marker with a name and its orbit or flight path, and an entry in solar.bodies so that it can be
// clicked and flown to like a planet; stepSystem sets its place from visitor.at(jd).
const VISITOR_NAMES = [
  { key: "halley", label: "Halley" },
  { key: "hale-bopp", label: "Hale-Bopp" },
  { key: "67p", label: "67P" },
  { key: "swift-tuttle", label: "Swift-Tuttle" },
  { key: "encke", label: "Encke" },
  { key: "neowise", label: "NEOWISE" },
  { key: "oumuamua", label: "ʻOumuamua" },
  { key: "borisov", label: "Borisov" },
  { key: "3i-atlas", label: "3I/ATLAS" },
];
const SPACECRAFT_NAMES = {
  "Voyager 1": { key: "voyager-1", label: "Voyager 1", motion: "escape" },
  "Voyager 2": { key: "voyager-2", label: "Voyager 2", motion: "escape" },
  "New Horizons": { key: "new-horizons", label: "New Horizons", motion: "escape" },
  Juno: { key: "juno", label: "Juno", motion: "jupiter" }, // circles Jupiter, so it travels with Jupiter
  "Parker Solar Probe": { key: "parker", label: "Parker Solar Probe", motion: "frozen" },
  "James Webb Space Telescope": { key: "jwst", label: "JWST", motion: "l2" },
};
const VISITOR_COLORS = { comet: 0x9fd8ff, interstellar: 0xff7ad9, spacecraft: 0xffd166 };

function spacecraftPosition(sc, motion, jd) {
  const path = sc.path;
  const last = path[path.length - 1];
  const here = { x: last[1], y: last[2], z: last[3] };
  if (motion === "frozen") return here; // an orbit of 88 days around the Sun, it stays where the data say
  if (motion === "l2") {
    const earth = planetPosition(ORBITS.planets["EM Bary"], jd);
    return { x: earth.x * 1.01, y: earth.y * 1.01, z: earth.z * 1.01 }; // the point L2, about 1.5 million km behind Earth
  }
  if (motion === "jupiter") {
    const jupiter = ORBITS.planets.Jupiter;
    const then = planetPosition(jupiter, last[0]);
    const now = planetPosition(jupiter, jd);
    return { x: now.x + here.x - then.x, y: now.y + here.y - then.y, z: now.z + here.z - then.z };
  }
  // escape: it flies on in a nearly straight line at the speed of its last two points
  const before = path[path.length - 2];
  const dt = last[0] - before[0];
  const t = jd - last[0];
  return {
    x: here.x + ((last[1] - before[1]) / dt) * t,
    y: here.y + ((last[2] - before[2]) / dt) * t,
    z: here.z + ((last[3] - before[3]) / dt) * t,
  };
}

// Off until the 3D models of the spacecraft are ready: nothing of the visitors is drawn or can be clicked.
// Set it to true together with removing "hidden" from the menu in index.html to show them again.
const SHOW_VISITORS = false;

function addVisitor({ key, label, kind, at, curve, color }) {
  if (!SHOW_VISITORS) return;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), new THREE.MeshBasicMaterial({ color }));
  const sprite = labelSprite(label, label.length > 10 ? 192 : 128);
  mesh.add(sprite);
  mesh.userData.label = sprite;
  mesh.userData.closeupRadii = 60; // the marker is a dot, not a body: the close-up stays well back so that its surroundings show
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  mesh.add(hit);
  solar.group.add(mesh);
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(curve.map((p) => mapEcliptic(p, new THREE.Vector3()))),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.4 })
  );
  solar.group.add(line);
  visitorLines.push(line);
  solar.bodies.push({ name: label, mesh, hit, visitor: { key, label, kind, at } });
}

ORBITS.bodies.forEach((body, i) => {
  const info = VISITOR_NAMES[i];
  addVisitor({ ...info, kind: body.kind, color: VISITOR_COLORS[body.kind], at: (jd) => bodyPosition(body.el, jd), curve: orbitCurve(body.el) });
});
for (const sc of ORBITS.spacecraft) {
  const info = SPACECRAFT_NAMES[sc.name];
  const curve = info.motion === "l2" ? [] : sc.path.map((r) => ({ x: r[1], y: r[2], z: r[3] }));
  addVisitor({ ...info, kind: "spacecraft", color: VISITOR_COLORS.spacecraft, at: (jd) => spacecraftPosition(sc, info.motion, jd), curve });
}

// What the story panel gets for a visitor: its name and the facts of this moment.
function visitorPlanet(body) {
  return { pl_name: body.name, solarOther: true, solarObject: visitorFacts(body.visitor, JD_AT_LOAD + solar.time * 365.25) };
}

// The numbers for the text of a visitor, worked out from the JPL data for the day on the screen.
function visitorFacts(visitor, jd) {
  const earth = planetPosition(ORBITS.planets["EM Bary"], jd);
  const here = visitor.at(jd);
  const facts = {
    key: visitor.key,
    kind: visitor.kind,
    sunAU: Math.hypot(here.x, here.y, here.z),
    earthAU: Math.hypot(here.x - earth.x, here.y - earth.y, here.z - earth.z),
    retrieved: ORBITS.retrieved,
  };
  const body = ORBITS.bodies[VISITOR_NAMES.findIndex((n) => n.key === visitor.key)];
  if (body) {
    const el = body.el;
    facts.q = el.q;
    facts.e = el.e;
    facts.incl = el.i;
    facts.perihelion = jdToDate(el.tp);
    if (el.e < 1) {
      facts.Q = el.a * (1 + el.e);
      facts.periodYears = el.per / 365.25;
      facts.nextPerihelion = jdToDate(el.tp + (el.tp < jd ? el.per : 0));
    } else {
      // The speed far away from the Sun, from the size of the hyperbola: v = k / sqrt(|a|), 1 AU per day is 1731.46 km/s.
      facts.vInf = (GAUSS_K / Math.sqrt(Math.abs(el.a))) * 1731.46;
    }
  }
  return facts;
}
const earthMesh = solar.bodies.find((b) => b.name === "Earth").mesh;

// The main asteroid belt between Mars and Jupiter. It is schematic: the thousands of points
// sit at random places, they are NOT real asteroids. What is real: the belt spans roughly 2.1 to
// 3.3 AU with most rocks around 2.7 AU, the orbits are tilted a few degrees, a rock at distance
// a needs a^1.5 years for one orbit, and the belt has gaps where Jupiter's pull has emptied the
// orbits (the Kirkwood gaps at 2.50, 2.82, 2.95 and 3.27 AU).
function seededRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BELT_VERTEX = `
  attribute float aAu;
  attribute float aAngle0;
  attribute float aNode;
  attribute float aInc;
  uniform float uTime;   // years on the system clock
  uniform float uSize;
  uniform vec3 uParts;   // the three thirds of the belt come in one after the other
  varying float vShade;
  varying float vPart;
  varying float vBig;    // 1 for the few larger rocks
  varying float vSeed;
  void main() {
    vPart = aAngle0 < 2.0944 ? uParts.x : aAngle0 < 4.1888 ? uParts.y : uParts.z;
    float years = pow(aAu, 1.5);                                // Kepler's third law
    float angle = aAngle0 + uTime * 6.2831853 / years;
    float r = 0.3 * sqrt(aAu);                                  // same distance mapping as the planets
    vec3 p = vec3(cos(angle) * r, sin(aInc) * r * sin(angle - aNode), sin(angle) * r);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    // Mostly fine dust-like points, a few larger rocks (sizes are a sign, not to scale). Capped: close to the belt big discs looked like snow.
    vSeed = fract(sin(aAngle0 * 91.7 + aNode * 13.1) * 43758.5453);
    vBig = step(0.985, vSeed);
    float size = 0.55 + 0.9 * fract(vSeed * 17.0) + vBig * 1.9;
    gl_PointSize = clamp(uSize * size / -mv.z, 1.0, 2.2 + vBig * 4.3);
    gl_Position = projectionMatrix * mv;
    // stony (S type, brownish) asteroids are more common in the inner belt, dark carbon rich ones (C type, grey) further out (NASA)
    vShade = clamp((aAu - 2.1) / 1.2 + (fract(vSeed * 31.0) - 0.5) * 0.8, 0.0, 1.0);
  }`;
const BELT_FRAGMENT = `
  varying float vShade;
  varying float vPart;
  varying float vBig;
  varying float vSeed;
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 2.0;
    // the larger ones are uneven lumps, lit from one side
    float edge = 1.0 - vBig * (0.22 + 0.2 * sin(atan(q.y, q.x) * 3.0 + vSeed * 40.0));
    float d = length(q) / edge;
    if (d > 1.0) discard;
    vec3 colour = mix(vec3(0.36, 0.23, 0.13), vec3(0.19, 0.17, 0.15), vShade); // linear light, so low numbers
    colour *= 1.0 + vBig * (0.25 - 0.35 * (q.x + q.y));
    gl_FragColor = vec4(colour, vPart * mix(0.8, 1.0, vBig) * smoothstep(1.0, 0.5, d));
    #include <colorspace_fragment>
  }`;

function asteroidBelt() {
  const random = seededRandom(42); // fixed seed: the same picture on every visit
  const KIRKWOOD_GAPS = [2.5, 2.82, 2.95, 3.27];
  // Five well known asteroid families, at roughly the distances of Flora, Vesta, Eunomia, Koronis
  // and Themis. Real families are a clump in distance, spread all around the orbit. Here they are
  // also clumped along the orbit, around a random angle, so the belt looks uneven. That part is
  // picture, not data.
  const FAMILIES = [2.2, 2.36, 2.64, 2.87, 3.13].map((a) => ({ a, angle: random() * Math.PI * 2 }));
  const gauss = () => (random() + random() + random() + random() - 2) * 1.73; // about mean 0, spread 1
  const count = 7000;
  const au = new Float32Array(count);
  const angle0 = new Float32Array(count);
  const node = new Float32Array(count);
  const inc = new Float32Array(count);
  for (let i = 0; i < count; ) {
    let a;
    let angle;
    if (random() < 0.4) {
      const family = FAMILIES[Math.floor(random() * FAMILIES.length)];
      a = family.a + gauss() * 0.05;
      angle = family.angle + gauss() * 0.55;
    } else {
      a = 2.1 + 1.2 * ((random() + random()) / 2); // triangular: most rocks near 2.7 AU
      angle = random() * Math.PI * 2;
      // Thin out some stretches of the belt so the background is uneven too.
      if (random() > 0.55 + 0.45 * Math.sin(2 * angle + 1.3) * Math.cos(angle * 3 + 0.4)) continue;
    }
    if (a < 2.05 || a > 3.35) continue;
    if (KIRKWOOD_GAPS.some((gap) => Math.abs(a - gap) < 0.025)) continue;
    au[i] = a;
    angle0[i] = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    node[i] = random() * Math.PI * 2;
    inc[i] = (Math.abs(random() + random() + random() - 1.5) / 1.5) * 0.24; // up to about 14 degrees
    i++;
  }

  const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3)); // unused, a draw call needs it
  geometry.setAttribute("aAu", new THREE.BufferAttribute(au, 1));
  geometry.setAttribute("aAngle0", new THREE.BufferAttribute(angle0, 1));
  geometry.setAttribute("aNode", new THREE.BufferAttribute(node, 1));
  geometry.setAttribute("aInc", new THREE.BufferAttribute(inc, 1));
  const belt = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uSize: { value: 3.0 }, uFade: { value: still ? 1 : 0 }, uParts: { value: new THREE.Vector3().setScalar(still ? 1 : 0) } },
      vertexShader: BELT_VERTEX,
      fragmentShader: BELT_FRAGMENT,
      transparent: true,
      depthWrite: false,
    })
  );
  belt.frustumCulled = false; // the real positions come from the shader, the bounds would be wrong
  return belt;
}

solar.belt = asteroidBelt();
solar.group.add(solar.belt);
const beltLabel = labelSprite("Asteroid belt", 288);
beltLabel.position.set(0.3 * Math.sqrt(2.7) * Math.cos(2.5), 0, 0.3 * Math.sqrt(2.7) * Math.sin(2.5));
solar.group.add(beltLabel);

// The distances of an exoplanet system follow the rule of the Solar System: a semi-major axis of a AU is drawn at 0.3 * sqrt(a), so
// PDS 70 b at 20.8 AU lies about as far out as Uranus. Many planets have no axis in the NASA table: it then comes from Kepler's third
// law, a^3 = M * P^2 (AU, solar masses, years). Most planets circle so close to their star that on this rule they would lie inside
// the drawn star (the stars are drawn far bigger than the distances, the Sun too). Then the whole system is spread out by one factor
// so that the innermost planet clears its star (in November 2026: 3,418 of 4,819 systems, by 1.5 in the middle and 5.8 at most), and
// the story of a planet says by how much. The proportions within a system stay right.
const EXO_STAR_RADIUS = 0.05; // a star of the Gaia sky without a known radius is drawn this size
const UNKNOWN_ORBIT = 0.6; // map units, where a planet of unknown orbit is drawn (a picture place, not a distance)
const SYSTEM_GAP = 0.02; // the room between the drawn star and the innermost planet
const axisOf = (p, mass) => (p.pl_orbper ? Math.cbrt(mass * (p.pl_orbper / 365.25) ** 2) : p.pl_orbsmax);
function exoLayout(star) {
  const starRadius = drawnStarRadius(star.st_rad);
  const mass = star.st_mass ?? 1; // sun-like fallback, only changes the drawn orbit radii
  const au = star.planets.filter((p) => p.pl_orbper || p.pl_orbsmax).map((p) => axisOf(p, mass));
  const biggest = Math.max(PLANET_DRAW_MIN, ...star.planets.map((p) => drawnPlanetRadius(p.pl_rade)));
  const clear = starRadius + 2 * biggest + SYSTEM_GAP;
  const stretch = au.length ? Math.max(1, clear / (0.3 * Math.sqrt(Math.min(...au)))) : 1;
  return { starRadius, stretch, au, orbitOf: (a) => stretch * 0.3 * Math.sqrt(a), unknownOrbit: Math.max(UNKNOWN_ORBIT, 2 * clear) };
}
function exoSystem(star) {
  if (star.blackHole) return blackHoleSystem(star);
  const real = realScale;
  const layout = exoLayout(star);
  const starRadius = real ? (star.st_rad ?? 1) * SUN_RADIUS : layout.starRadius; // real: the star radius in solar radii, a missing one counts as 1
  const mass = star.st_mass ?? 1;
  const planets = star.planets
    .map((p) => {
      // A planet with neither a period nor an axis (7 of them) has no known orbit. It is drawn at a marked place next to the star, without
      // an orbit line and without moving, and the story says so.
      const known = !!(p.pl_orbper || p.pl_orbsmax);
      // A planet without a period (mostly directly imaged ones far from the star) has a measured semi-major axis instead; the period
      // then follows from Kepler's third law, P^2 = a^3 / M (years, AU, solar masses). The same law gives the axis from a period.
      const years = !known ? Infinity : p.pl_orbper ? p.pl_orbper / 365.25 : Math.sqrt(p.pl_orbsmax ** 3 / mass);
      return {
        name: p.pl_name,
        years,
        orbitUnknown: !known,
        au: !known ? null : p.pl_orbper ? Math.cbrt(mass * years * years) : p.pl_orbsmax,
        size: real && p.pl_rade ? (SUN_RADIUS * p.pl_rade) / EARTH_RADII_PER_SUN : 0, // the real radius, only the real scale uses it
        // A planet without a known radius keeps the smallest size of the scale; the story panel says that it is
        // unknown, which is honest, while leaving it out would hide the planet altogether.
        drawn: real ? 0 : drawnPlanetRadius(p.pl_rade),
        type: planetType(p.pl_rade),
        temp: p.pl_eqt,
        color: p.habitable ? 0x6fd3a0 : 0xb0b8c8,
      };
    });
  const knownAu = planets.filter((p) => p.au).map((p) => p.au);
  for (const p of planets) {
    if (real) p.orbit = p.orbitUnknown ? Math.max(UNKNOWN_ORBIT, 4 * starRadius) : p.au * REAL_K; // real: the semi-major axis in AU
    else p.orbit = p.orbitUnknown ? layout.unknownOrbit : layout.orbitOf(p.au);
  }
  const outer = Math.max(0.15, ...planets.map((p) => p.orbit));

  const system = makeSystem({
    starName: star.hostname,
    starColor: star.color,
    starRadius,
    planets,
    viewDistance: real ? Math.max(2 * outer, 30 * starRadius, 0.5) : Math.max(0.6, 2 * outer), // a compact system keeps room round its star
  });
  if (real) for (const b of system.bodies) applyBodyScale(b, true);

  // The zone is drawn with the same distance mapping as the orbits, so a planet that sits
  // in the zone in reality sits in the drawn band too.
  const zone = zoneAu(star);
  if (zone && knownAu.length) {
    const toMap = (au) => (real ? REAL_K * au : layout.orbitOf(au));
    addZone(system, toMap(zone.inner), toMap(zone.outer));
  }
  if (star.companion && !real) {
    const c = star.companion;
    const r = (drawnStarRadius(star.st_rad) * c.st_rad) / star.st_rad; // the real ratio of the two radii
    const body = starBody(c.color, c.hostname, r);
    // in the real direction from the star, as the sky shows the pair (Hipparcos positions), at the drawn distance
    body.position.copy(skyDirection(c).sub(skyDirection(star)).normalize().multiplyScalar(COMPANION_PLACE));
    body.add(starGlow(c.color, r * 7));
    const label = labelSprite(c.hostname);
    body.add(label);
    system.group.add(body);
    system.companion = body;
    system.viewDistance = Math.max(system.viewDistance, 1.8 * COMPANION_PLACE); // both in the picture
  }
  // the neighbour of the same star system (Proxima beside A and B, and the other way round): only one system is drawn at a time, so the
  // other is marked with a ring and its name, in its direction, just outside the drawn system; a click flies there
  const neighbour = NEIGHBOURS[star.hostname] && stars.find((s) => s.hostname === NEIGHBOURS[star.hostname].to);
  if (neighbour && !real) {
    const n = NEIGHBOURS[star.hostname];
    const reach = 1.3 * Math.max(outer, star.companion ? COMPANION_PLACE : 0);
    // the direction seen from above: its up and down part is shrunk, else the mark (from Proxima, A and B lie below) hides under the cards at
    // the bottom of the screen
    const dir = toMapPosition(neighbour, new THREE.Vector3()).sub(toMapPosition(star, new THREE.Vector3()));
    dir.y *= 0.2;
    const at = dir.normalize().multiplyScalar(reach);
    const ring = greenRing();
    ring.position.copy(at);
    const label = labelSprite(`${n.label} · ${fmt(n.ly, 1)} ${UI[lang].lightYears}`);
    label.position.copy(at);
    system.group.add(ring, label);
    system.neighbour = { star: neighbour, hit: ring, dir: dir.clone() };
    system.viewDistance = Math.max(system.viewDistance, 1.9 * reach); // the mark in the picture too
  }
  system.star = star; // a click on one of its planets needs the star data for the story
  return system;
}

// Candidate zone: the distances where a planet's equilibrium temperature would be inside the
// same range that makes it a candidate in the menu (the rule comes with the data). It uses
// T = T_star * sqrt(R_star / (2a)) * (1 - A)^(1/4) with an Earth like albedo A of 0.3.
// A guess, not a measurement: it says nothing about atmosphere or water.
const RSUN_AU = 0.00465047;
const ASSUMED_ALBEDO = 0.3;
let rule = null; // { temp_min, temp_max, radius_max }, set when the data is loaded

function zoneAu(star) {
  if (!rule || !star.st_rad || !star.st_teff) return null;
  const distanceAt = (kelvin) =>
    ((star.st_rad * RSUN_AU) / 2) * (star.st_teff / kelvin) ** 2 * Math.sqrt(1 - ASSUMED_ALBEDO);
  return { inner: distanceAt(rule.temp_max), outer: distanceAt(rule.temp_min) };
}

function addZone(system, inner, outer) {
  if (outer <= inner) return; // the whole band is beyond the drawn area
  // A soft band: it fades in and out at the edges, so it reads as a hint and not as a solid ring. The edges are
  // soft only in the drawing, the zone itself has sharp limits (the temperatures of the candidate rule).
  const band = new THREE.Mesh(
    new THREE.RingGeometry(inner, outer, 128),
    new THREE.ShaderMaterial({
      uniforms: { uInner: { value: inner }, uOuter: { value: outer }, uFade: SOFT_FADE, uShow: { value: 1 } },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float uInner;
        uniform float uOuter;
        uniform float uFade;
        uniform float uShow;
        varying vec3 vPos;
        void main() {
          float t = (length(vPos.xy) - uInner) / (uOuter - uInner);
          float a = uShow * 0.11 * smoothstep(0.0, 0.3, t) * (1.0 - smoothstep(0.7, 1.0, t)) * uFade;
          if (a < 0.001) discard;
          gl_FragColor = vec4(pow(vec3(0.3, 0.8, 0.55), vec3(2.2)), a);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  band.rotation.x = -Math.PI / 2; // a ring is born standing up, the orbits lie flat
  system.group.add(band);
  system.zone = true;
  band.visible = zoneOn;
  system.zoneMesh = band; // the close-up hides it, see enterCloseup
}

function disposeSystem(system) {
  scene.remove(system.group);
  system.group.traverse((o) => {
    o.geometry?.dispose();
    o.material?.map?.dispose();
    // the textures held by the uniforms of a shader material (a planet's surface, a ring) are not freed by dispose() of the material
    for (const uniform of Object.values(o.material?.uniforms ?? {})) if (uniform?.value?.isTexture) uniform.value.dispose();
    o.material?.dispose();
  });
}

// The graphics card can take the drawing context away (memory, a driver reset, another tab): the picture then goes black or stays in pieces.
// The context is given back by the browser; the page is built again from scratch then, which is the only sure way to have everything on the card.
renderer.domElement.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  trackOnce("webgl-context-lost");
});
// While a workshop is open over the map, the map is not seen: the page waits with building itself again until the workshop is closed,
// so what one is building there is not thrown away in the middle
renderer.domElement.addEventListener("webglcontextrestored", () => {
  if (!document.querySelector(".island")) return location.reload();
  const wait = new MutationObserver(() => {
    if (document.querySelector(".island")) return;
    wait.disconnect();
    location.reload();
  });
  wait.observe(document.body, { childList: true, subtree: true });
});

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

// Ring around the selected star. sizeAttenuation is off so it keeps the same size
// on screen, otherwise it would vanish when the camera is far away.
function ringTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.strokeStyle = "#7cffb2";
  g.lineWidth = 4;
  g.beginPath();
  g.arc(32, 32, 26, 0, Math.PI * 2);
  g.stroke();
  return new THREE.CanvasTexture(c);
}
const ring = new THREE.Sprite(
  new THREE.SpriteMaterial({ map: ringTexture(), sizeAttenuation: false, depthTest: false, transparent: true })
);
ring.scale.set(0.056, 0.056, 1);
ring.visible = false;
scene.add(ring);
// The ring stays hidden while the page flies in, and comes in softly with the stars of the Gaia layer (or a little later without them),
// so that the first view is the planet alone.
ring.material.opacity = 0;
let ringShown = false;
function fadeRingIn() {
  if (ringShown) return;
  ringShown = true;
  const from = performance.now();
  const step = () => {
    const u = Math.min(1, (performance.now() - from) / 2000);
    ring.material.opacity = u;
    if (u < 1) requestAnimationFrame(step);
  };
  step();
}

const FLIGHT_MS = 1400; // a flight may set its own (flight.ms)
let flight = null;
let pathKeepSolar = false; // the flight of the discovery trail keeps the Solar System of the map in view (stepFlight)
let current = null; // { star, system, follow } of the menu entry that is shown
let activeExo = null; // the one exoplanet system that exists at a time

// The camera looks from above, the orbits lie flat and a side view would stack all
// planets on one line. The ring follows the chosen planet while it moves.
const VIEW_DIRECTION = new THREE.Vector3(0, 0.8, 0.6);

// The usual view looks from above and from the front. A system with a marked neighbour is looked at from the side of the line to it, so that
// the mark lies left or right of the star and not under the cards at the bottom of the screen.
function viewDirectionOf(system) {
  const d = system.neighbour?.dir;
  return d ? new THREE.Vector3(d.z, 0, -d.x).normalize().multiplyScalar(0.6).setY(0.8) : VIEW_DIRECTION;
}
function flyTo({ star, system }) {
  const target = toMapPosition(star, new THREE.Vector3());
  system.group.position.copy(target);
  startFlight(() => target, system.viewDistance, viewDirectionOf(system));
  ring.visible = true;
}

// A flight to a place and a point to look at, both given (the atlas: from the Earth, from the side).
function flyToView(view, ms = 2600) {
  leaveCloseup();
  ring.visible = false;
  flight = { start: performance.now(), fromPos: camera.position.clone(), fromTarget: controls.target.clone(), view, ms };
}
// The same distance and direction, but a point in the middle of the view (a star of the atlas that was clicked).
function panToPoint(point) {
  const delta = point.clone().sub(controls.target);
  flyToView({ position: camera.position.clone().add(delta), target: point.clone() }, 900);
}

// The target is a function because a planet keeps moving while the camera flies to it.
function startFlight(getTarget, distance, direction = VIEW_DIRECTION, spherical = false) {
  hideSgrA(); // any other flight ends the look at Sagittarius A*
  hideCrab(); // and at the Crab Nebula
  hideExhibit(); // and at the 3D picture of a discovery
  flight = {
    start: performance.now(),
    fromPos: camera.position.clone(),
    fromTarget: controls.target.clone(),
    getTarget,
    distance,
    direction,
    spherical,
  };
  if (spherical) {
    // Close to a planet the camera does not go in a straight line to its new place (that line can lead through the planet, for example
    // from the front of the planet to its lit side). It turns around the planet on the way: the direction as seen from the planet is
    // turned step by step, the distance changes evenly.
    const rel = camera.position.clone().sub(getTarget());
    flight.r0 = rel.length();
    flight.dir0 = rel.normalize();
    flight.turn = new THREE.Quaternion().setFromUnitVectors(flight.dir0, direction.clone().normalize());
  }
}
const flightQ = new THREE.Quaternion();
const flightDir = new THREE.Vector3();

// Close-up of the chosen planet. The camera stays with it while it travels around the star.
let closeup = false;

function leaveCloseup() {
  closeup = false;
  // The green zone is a flat disc through the orbit plane. Close to a planet it would cut through
  // the planet and tint half of it, so it is only shown in the system view.
  if (current?.system.zoneMesh) current.system.zoneMesh.visible = zoneOn && !quiet;
  if (current?.follow?.userData.label) current.follow.userData.label.visible = true;
}

function showSystem(star, planet, silent = false) {
  leaveCloseup();
  let system;
  let follow;
  // In the real scale only the system we are in exists: going to another star is a cut to its system.
  if (realScale && !star.solarSystem && realHome !== star) setHome(star);
  if (realScale && star.solarSystem && realHome) setHome(null);
  if (star.solarSystem) {
    system = solar;
    follow = solar.bodies.find((b) => b.name === planet.pl_name)?.mesh ?? earthMesh;
  } else if (activeExo?.star === star) {
    // The system is already in the sky, because a trip built it early (buildTripTarget) or it is the home of the
    // real scale. Building it again would put its planets back on their starting places, which looks like the
    // whole system jumped at the moment of the arrival.
    system = activeExo;
    follow = system.bodies.find((b) => b.name === planet.pl_name)?.mesh;
  } else {
    if (activeExo) disposeSystem(activeExo);
    activeExo = system = exoSystem(star);
    // Put the planets on their orbits right away. Before the first frame they all sit in the middle, and a
    // close-up started now would look from the wrong side (the night side) of the planet.
    stepSystem(system, 0);
    follow = system.bodies.find((b) => b.name === planet.pl_name)?.mesh;
  }
  current = { star, system, follow, planet };
  // The first view is always the whole system, the close-up is one button away.
  flyTo(current);
  if (!silent) showStory(star, planet);
}

// Story panel. The text always stays visible, the audio is an extra.
const storyPanel = document.getElementById("story");
// The story panel (the "info" of a planet) is closed until the Info button at the top right is pressed. The button
// shows up as soon as there is a story. While a trip flies (quiet) both are hidden.
const infoButton = document.getElementById("info-button");
// the word on the Info button and on the empty story window, in the language of the page
const INFO_LABEL = { en: "Info", de: "Info", ja: "情報", bg: "Инфо" };
let storyOpen = false;
let hasStory = false;
function applyStoryVisibility() {
  storyPanel.hidden = quiet || !storyOpen;
  infoButton.hidden = quiet;
  document.getElementById("info-story").hidden = quiet;
  if (!hasStory) {
    // No planet chosen yet: the window says so instead of staying empty.
    document.getElementById("story-title").textContent = INFO_LABEL[lang] ?? INFO_LABEL.en;
    document.getElementById("story-type").hidden = true;
    const p = document.createElement("p");
    p.textContent = TRAVEL_UI[lang].infoEmpty;
    document.getElementById("story-text").replaceChildren(p);
    document.getElementById("story-learn")?.remove(); // the learning step belonged to the story
    listenButton.hidden = true;
    closeupButton.hidden = true;
  } else {
    listenButton.hidden = false;
  }
  infoButton.setAttribute("aria-expanded", String(storyOpen));
  document.getElementById("info-story").setAttribute("aria-expanded", String(storyOpen));
  layoutView();
}
// On a wide screen the Info button is a small round "i" beside the ring of the chosen object, and only there while something is chosen; on a
// phone it stays the round button at the bottom right, in reach of the thumb (style.css).
const infoTmp = new THREE.Vector3();
function placeInfoButton() {
  if (phone.matches) return infoButton.classList.remove("away");
  const show = hasStory && ring.visible && !quiet;
  if (show) {
    infoTmp.copy(ring.position).project(camera);
    const x = (infoTmp.x * 0.5 + 0.5) * window.innerWidth;
    const y = (0.5 - infoTmp.y * 0.5) * window.innerHeight;
    const inView = infoTmp.z < 1 && x > 20 && x < window.innerWidth - 40 && y > 70 && y < window.innerHeight - 40;
    infoButton.classList.toggle("away", !inView && !storyOpen);
    if (inView) infoButton.style.transform = `translate(${Math.round(x + 22)}px, ${Math.round(y - 34)}px)`;
  } else infoButton.classList.toggle("away", !storyOpen);
  if (!show && storyOpen) infoButton.style.transform = "";
}
infoButton.addEventListener("click", () => {
  if (!storyOpen) closeOthers("info");
  storyOpen = !storyOpen;
  if (storyOpen) trackOnce("info-open");
  applyStoryVisibility();
});
// On a phone the text of a place was only reachable through the menu, and there was no visible way back. So a small card stands at the
// bottom while one is close to a body: a slim bar with the way back to the overview, the name and "More" (the whole story), so that the
// body stays in sight. The Sun has no story window: "More" unfolds two sentences in the bar.
const PLACE_CARD = {
  en: { back: "‹ Overview", more: "More", close: "Close", sun: "The Sun is our star, a ball of very hot gas. Its light takes about eight minutes to reach the Earth." },
  de: { back: "‹ Übersicht", more: "Mehr", close: "Schließen", sun: "Die Sonne ist unser Stern, eine Kugel aus sehr heißem Gas. Ihr Licht braucht etwa acht Minuten bis zur Erde." },
  ja: { back: "‹ 全体表示", more: "もっと見る", close: "閉じる", sun: "太陽は私たちの恒星で、非常に高温のガスの球です。その光は約8分で地球に届きます。" },
  bg: { back: "‹ Обзор", more: "Още", close: "Затвори", sun: "Слънцето е нашата звезда, кълбо от много горещ газ. Светлината му стига до Земята за около осем минути." },
};
let placeCard = null;
let placeShown = "";
function buildPlaceCard() {
  const card = document.createElement("section");
  card.id = "place-card";
  card.hidden = true;
  const title = document.createElement("h2");
  const text = document.createElement("p");
  const row = document.createElement("div");
  text.hidden = true;
  const back = document.createElement("button");
  const more = document.createElement("button");
  back.type = more.type = "button";
  back.addEventListener("click", () => {
    track("card-home");
    storyOpen = false; // on a wide screen the story can be open: it belongs to the place that is left
    applyStoryVisibility();
    goHome();
  });
  more.addEventListener("click", () => {
    if (placeShown.endsWith("|sun")) return void (text.hidden = !text.hidden);
    closeOthers("info");
    storyOpen = phone.matches || !storyOpen; // on a wide screen the bar stays, so the same button closes the story
    applyStoryVisibility();
  });
  row.append(back, title, more);
  card.append(text, row);
  const close = document.createElement("button");
  close.type = "button";
  close.id = "story-close";
  close.textContent = "×";
  close.addEventListener("click", () => {
    storyOpen = false;
    applyStoryVisibility();
  });
  document.getElementById("story-actions").append(close);
  document.body.append(card);
  return { card, title, text, back, more, close };
}
// called with every picture; the page is only touched when the card changes
function updatePlaceCard() {
  const open = (id) => document.getElementById(id)?.hidden === false;
  const busy = quiet || trip || !infoPanel.hidden || ["profile-panel", "planner-panel", "atlas-panel", "zone-panel", "tour", "dpath", "trip-hud", "pick-hint", "flight-caption"].some(open);
  const atBody = !busy && current && hasStory && (closeup || !current.star.solarSystem); // another system: its view too, there is no "Info" in the menu any more
  const atSun = !busy && !closeup && solar.group.visible && camera.position.distanceTo(sun.position) < SUN_RADIUS * 9;
  const key = busy || (storyOpen && phone.matches) || (!atBody && !atSun) ? "" : `${lang}|${atSun ? "sun" : storyId}`; // on a wide screen the way back stays beside the story
  if (key === placeShown) return;
  placeShown = key;
  placeCard ??= buildPlaceCard();
  const tx = PLACE_CARD[lang] ?? PLACE_CARD.en;
  placeCard.card.hidden = !key;
  placeCard.close.setAttribute("aria-label", tx.close);
  document.body.classList.toggle("place-card-on", !!key);
  if (!key) return;
  placeCard.title.textContent = atSun ? TRAVEL_UI[lang].sun : document.getElementById("story-title").textContent;
  placeCard.text.textContent = tx.sun;
  placeCard.text.hidden = true;
  placeCard.back.textContent = tx.back;
  placeCard.more.textContent = tx.more;
}
const listenButton = document.getElementById("story-listen");
const closeupButton = document.getElementById("story-closeup");
let storyParagraphs = [];
// The drawings of the tour follow the voice, and without a voice (muted, a phone that does not tell when it starts a sentence) a clock goes
// through the paragraphs by their length. A drawing stays until the next one, so that there is always something to see.
let cueTimers = [];
function clearCues() {
  cueTimers.forEach(clearTimeout);
  cueTimers = [];
}
function playCue(i) {
  const cue = storyCues[i];
  if (cue?.peek) {
    habCards.hide();
    peekStart();
    return;
  }
  peekEnd(true);
  if (cue && lastStory && !tourBar.hidden) habCards.show(cue, lang, lastStory.star, lastStory.planet);
  else habCards.hide(); // a drawing is there only while its own sentence is read, the next one comes with its sentence
}
function cueTimeline(from) {
  clearCues();
  let at = 0;
  for (let i = from; i < storyParagraphs.length; i++) {
    if (i === from) playCue(i);
    else cueTimers.push(setTimeout(() => playCue(i), at));
    at += (storyParagraphs[i].length / 14) * 1000 + 500; // about fourteen letters a second
  }
  cueTimers.push(setTimeout(() => (peekEnd(true), habCards.hide()), at));
}
let peekReal = null; // { star, planet } while the tour shows the system to true scale for a moment (see peekStart)
let storyCues = []; // for each paragraph: the extra of the tour whose drawing plays while it is read, or null
const habCards = createHabCards();

function updateCloseupButton() {
  closeupButton.hidden = !current?.follow; // a system without a placed planet has nothing to zoom to
  closeupButton.textContent = closeup ? UI[lang].back : UI[lang].closeup;
  updateInfoTexts();
  layoutView();
}

// The zone and belt notes always stay in the info window (burger button), so they can be read
// before the zone or the belt is on screen.
function updateInfoTexts() {
  document.getElementById("legal-link").textContent = UI[lang].legalLink;
  document.getElementById("feedback-link").textContent = ({ de: "✉ Fehler oder Idee melden", ja: "✉ 間違いやアイデアを知らせる", bg: "✉ Докладвай грешка или идея" })[lang] ?? "✉ Report a mistake or an idea";
  if (rule) document.getElementById("zone-text").textContent = UI[lang].zone(rule.temp_min, rule.temp_max);
  document.getElementById("belt-note").textContent = UI[lang].beltNote;
  document.getElementById("scale-note").textContent = UI[lang].scaleNote;
}

// The panels lie on top of the canvas. The camera looks at the middle of the free space between
// them, so the planet is not hidden behind the text. When that space is too narrow (small
// window), the story shrinks to title and buttons while we are in a close-up.
const MIN_FREE_PX = 240;
let panelFlew = false; // My Universe has flown the camera somewhere (a step, a discovery): the picture then sits beside the panel
function layoutView() {
  storyPanel.classList.remove("compact");
  const w = window.innerWidth;
  const hudRight = document.getElementById("hud").getBoundingClientRect().right;
  // The atlas sits at the right on a wide screen (it lies over the picture, see below).
  const atlasPanel = document.getElementById("atlas-panel");
  // On a phone the atlas and the zone quiz are sheets at the bottom: the picture is centred in the part above the sheet (a sheet that is
  // pushed down, see below, leaves the whole screen).
  const profilePanel = document.getElementById("profile-panel"); // My Universe: at the right, on a phone a sheet at the bottom
  const sheet = w <= 640 ? [atlasPanel, document.getElementById("zone-panel"), profilePanel].find((p) => !p.hidden) : null;
  if (sheet) {
    const h = window.innerHeight;
    camera.setViewOffset(w, h, 0, h / 2 - Math.min(sheet.getBoundingClientRect().top, h) / 2, w, h);
    camera.updateProjectionMatrix();
    return;
  }
  const side = [profilePanel, atlasPanel, storyPanel].find((p) => !p.hidden);
  const right = side ? side.getBoundingClientRect().left : w;
  // The picture stays in the middle of the window as long as the middle is free: a panel at the right (Info, the atlas) lies over the right
  // side and does not move the picture, so that opening it does not make the camera jump. Only when the panel reaches over the middle (a
  // narrow window) the picture is centred between the menu at the left and the panel, so that it is not hidden behind it.
  const roomy = right - hudRight >= MIN_FREE_PX;
  const middleFree = right >= w / 2 + 150;
  storyPanel.classList.toggle("compact", closeup && !roomy && w > 640); // on a phone the story was asked for: with its text
  // My Universe is different: its learning steps fly to what they show, and that should sit beside the panel, not under it. Only once a step
  // or a discovery has flown somewhere: opening the panel alone does not move the picture (it jumped to the side at every click).
  if (profilePanel.hidden) panelFlew = false;
  const learning = side === profilePanel && panelFlew;
  if ((learning || !middleFree) && roomy) camera.setViewOffset(w, window.innerHeight, w / 2 - (hudRight + right) / 2, 0, w, window.innerHeight);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", layoutView);

const CLOSEUP_RADII = 3; // camera distance in planet radii

// keepView: the camera keeps the side it is on (the end of a trip) instead of turning to the lit side.
function enterCloseup(keepView = false) {
  closeup = true;
  if (current.system.zoneMesh) current.system.zoneMesh.visible = false;
  if (current.follow.userData.label) current.follow.userData.label.visible = false;
  // the real scale shrinks the planet meshes, and a moon with its planet
  const radius = current.follow.geometry.parameters.radius * current.follow.scale.x * (current.follow.userData.moon ? current.follow.parent.scale.x : 1);
  const follow = current.follow;
  // The camera comes in from the side of the star, a little from above. Seen from there the planet
  // shows its lit half. From a fixed direction it was often the night side, and a dark planet
  // looked like a black ball. The planet keeps moving, so the view slowly turns towards the night.
  const planetPos = follow.getWorldPosition(new THREE.Vector3());
  const toStar = current.system.group.getWorldPosition(new THREE.Vector3()).sub(planetPos).normalize();
  if (toStar.lengthSq() === 0) toStar.set(0, 0, 1); // the star itself is the target, there is no star direction
  const direction = keepView ? camera.position.clone().sub(planetPos).normalize() : toStar.multiplyScalar(0.75).add(new THREE.Vector3(0, 0.55, 0)).normalize();
  // Coming from close by (the end of a trip), the camera turns around the planet; from far away a straight flight is fine.
  const near = !keepView && camera.position.distanceTo(planetPos) < radius * 12;
  startFlight(() => follow.getWorldPosition(new THREE.Vector3()), radius * (follow.userData.closeupRadii ?? CLOSEUP_RADII), direction, near);
  ring.visible = false; // the ring would sit on top of the planet we are looking at
}

closeupButton.addEventListener("click", () => {
  if (closeup) {
    leaveCloseup();
    flyTo(current);
  } else {
    enterCloseup();
  }
  updateCloseupButton();
});

// The browser language decides the first time, afterwards the choice is remembered.
const savedLang = (() => {
  try {
    return localStorage.getItem("lang");
  } catch {
    return null; // storage can be blocked, the app works without it
  }
})();
let lang = savedLang in UI ? savedLang : ["de", "ja", "bg"].find((l) => navigator.language?.startsWith(l)) ?? "en";

// Reading aloud: a recorded clip is played when there is one (the same voice on every device),
// otherwise the browser's own voice reads the text. Clips come from src/make_audio.py.
let narration = null;
let playing = false;
let storyId = "";

// The look of the exoplanets. "Artistic" is the default because it is the one that looks good,
// it adds invented patterns and says so in the panel. "Schematic" shows only what is measured and
// stays one click away. A visitor who picked one keeps it.
const savedLook = (() => {
  try {
    return localStorage.getItem("look");
  } catch {
    return null;
  }
})();
let look = savedLook === "schematic" ? "schematic" : "artistic";
artUniform.value = look === "artistic" ? 1 : 0;

function stopSpeaking() {
  clearCues();
  peekEnd(false);
  if (narration) {
    narration.onended = narration.onerror = null; // a manual stop must not trigger the fallback
    narration.pause();
    narration = null;
  }
  if (playing) {
    stopReading();
    window.speechSynthesis?.cancel(); // only its own voice: a discovery being read (speak.js) goes on
  }
  playing = false;
  habCards.hide();
  listenButton.textContent = UI[lang].listen;
}

function speakWithBrowser() {
  if (!("speechSynthesis" in window)) return stopSpeaking();
  // The same reading as on the trail of discoveries (speak.js): a voice on the device, one more try when a phone drops the first sentence, and
  // the drawings of the tour follow the paragraph that begins.
  const started = readAloud(lang, storyParagraphs, stopSpeaking, true, (i) => (tourBar.hidden ? habCards.hide() : cueTimeline(i)));
  if (!started) stopSpeaking();
}

// Under the story: the learning step that fits the place (learn.js), one click away in My Universe. Set once the learning paths are made.
let learnForPlace = null;
let lastStory = null;
function showStoryLearn(star, planet) {
  document.getElementById("story-learn")?.remove();
  const fit = learnForPlace?.({
    name: planet.pl_name,
    host: star.hostname,
    solar: !!star.solarSystem || !!planet.solarOther,
    moon: !!planet.moon,
    habitable: !!planet.habitable,
    radius: planet.pl_rade ?? null,
  });
  if (!fit) return;
  const b = document.createElement("button");
  b.type = "button";
  b.id = "story-learn";
  const small = document.createElement("small");
  small.textContent = fit.label;
  const strong = document.createElement("strong");
  strong.textContent = fit.title;
  const line = document.createElement("span");
  line.textContent = fit.line;
  const arrow = document.createElement("i");
  arrow.textContent = "›";
  arrow.setAttribute("aria-hidden", "true");
  b.append(small, strong, line, arrow);
  b.addEventListener("click", () => universe?.openLearnStep(fit.step));
  document.getElementById("story-text").after(b);
}

function showStory(star, planet, quiet = false) {
  stopSpeaking();
  storyId = slug(planet.pl_name);
  const story = buildStory(star, planet, lang);
  storyParagraphs = story.paragraphs;
  const fact = planet.habitable ? HAB_FACTS[planet.pl_name] : null;
  // before the closing caution: what the official sources say, then the extras worked out from the numbers (each with a drawing, see habextras.js)
  const extras = planet.habitable && !star.solarSystem && !planet.solarOther ? habExtras(star, planet, lang, zoneAu(star)) : [];
  const cues = new Map(extras.map((e) => [e.text, e]));
  if (fact || extras.length) {
    // the extras are mixed in between the paragraphs of the story, so that a drawing comes soon and then every half minute or so
    const body = [...storyParagraphs.slice(0, -1), ...(fact ? [fact[lang] ?? fact.en] : [])];
    const mixed = [];
    for (let k = 0; k < Math.max(body.length, extras.length); k++) {
      if (k < body.length) mixed.push(body[k]);
      if (k < extras.length) mixed.push(extras[k].text);
    }
    storyParagraphs = [...mixed, storyParagraphs.at(-1)];
  }
  if (star.planets?.includes(planet) && !planet.pl_orbper && !planet.pl_orbsmax) {
    storyParagraphs = [...storyParagraphs, TRAVEL_UI[lang].orbitUnknown]; // see exoSystem
  }
  // a system spread out so that its planets clear the drawn star (exoLayout): the story says by how much
  if (!star.solarSystem && star.planets?.includes(planet) && !realScale) {
    const { stretch } = exoLayout(star);
    if (stretch >= 1.05) storyParagraphs = [...storyParagraphs, TRAVEL_UI[lang].stretched(fmt(stretch, 1))];
  }
  storyCues = storyParagraphs.map((p) => cues.get(p) ?? null);
  listenButton.hidden = storyParagraphs.length === 0;
  document.getElementById("story-title").textContent = story.title;
  // The type line is shown, not read aloud, so the recorded clips stay valid. Earth is a real
  // photograph, so it needs no "schematic" warning.
  const typeLine = document.getElementById("story-type");
  const noType = !!star.solarSystem || !!planet.solarOther;
  const note = planet.noteKey ? UI[lang][planet.noteKey] : null; // a planet of ours whose map needs a word of explanation
  typeLine.hidden = noType && !note;
  if (note) {
    typeLine.textContent = note;
  } else if (!noType) {
    const t = UI[lang];
    typeLine.textContent = `${(planet.radius_calculated ? t.typeLineCalc : t.typeLine)(t.types[planetType(planet.pl_rade)])} ${look === "artistic" ? t.artistic : t.schematic}`;
  }
  document.getElementById("story-text").replaceChildren(
    ...storyParagraphs.map((text) => {
      const p = document.createElement("p");
      p.textContent = text;
      return p;
    })
  );
  lastStory = { star, planet };
  document.getElementById("story-source")?.remove();
  if (fact) {
    const a = document.createElement("a");
    a.id = "story-source";
    a.href = fact.src;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = `${UI[lang].dailySource ?? "Source"}: ${new URL(fact.src).hostname}`;
    document.getElementById("story-text").after(a);
  }
  showStoryLearn(star, planet);
  hasStory = true;
  applyStoryVisibility();
  updateCloseupButton();
  if (!quiet && !planet.moon) explorer?.viewed(planet.pl_name, !!planet.habitable);
  if (!quiet) readOnArrival();
  if (!quiet && !tourBar.hidden && extras.length) cueTimeline(0);
}
// Wherever one flies (a click, the search, a trip, the tour of the habitable worlds), the text of the place is read once one has arrived.
// Not on the first view, not while a discovery or a learning step tells its own story, and not with the reading switched off.
let arrivalRead = 0;
// A discovery tells its own story: no recording of the place on top of it, until the visitor taps something again.
let ownStory = false;
document.addEventListener("pointerdown", () => (ownStory = false), true);
function tellOwnStory() {
  ownStory = true;
  clearInterval(arrivalRead);
  stopSpeaking();
}
function readOnArrival() {
  clearInterval(arrivalRead);
  const told = () => ownStory || isReading() || !!afterTrip || !document.getElementById("profile-panel")?.hidden;
  if (!autoVoice() || !navigator.userActivation?.hasBeenActive || told()) return;
  const id = storyId;
  let still = 0;
  arrivalRead = setInterval(() => {
    if (storyId !== id || told()) return clearInterval(arrivalRead);
    if (flight || (trip && !trip.arrived)) return void (still = 0);
    if (++still < 4) return; // a moment to look first
    clearInterval(arrivalRead);
    if (!playing && !listenButton.hidden && autoVoice()) listenButton.click();
  }, 300);
}

listenButton.addEventListener("click", () => {
  if (playing) return stopSpeaking();
  playing = true;
  track("listen-start");
  listenButton.textContent = UI[lang].stop;
  speakWithBrowser(); // everything is read by the voice of the browser; the recorded voices are not used any more
});

// Clicking a planet in the scene opens its close-up. A click is a press and release that hardly
// moved, anything longer is a drag that turns the view.
const raycaster = new THREE.Raycaster();
let pressAt = null;
canvas.addEventListener("pointerdown", (e) => (pressAt = { x: e.clientX, y: e.clientY }));
canvas.addEventListener("pointerup", (e) => {
  if (!pressAt) return;
  const moved = Math.hypot(e.clientX - pressAt.x, e.clientY - pressAt.y);
  pressAt = null;
  const slop = e.pointerType === "touch" ? 12 : 5; // a finger wobbles more than a mouse while it taps
  if (moved < slop && atlas?.pick(e.clientX, e.clientY, camera)) return; // a star of a constellation in the learning panel
  if (moved < slop) (picking ? pickForPlanner : measuring ? pickMeasure : pickPlanet)(e.clientX, e.clientY);
});

function pickPlanet(x, y) {
  const systems = [solar, activeExo].filter((s) => s?.group.visible);
  if (activeExo?.neighbour && activeExo.group.visible) {
    raycaster.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
    if (raycaster.intersectObject(activeExo.neighbour.hit, false).length) {
      track("neighbour-click");
      return showPlace({ kind: "star", star: activeExo.neighbour.star });
    }
  }
  const moons = systems.flatMap((s) => s.bodies.flatMap((b) => (b.moons ?? []).map((moon) => ({ system: s, body: b, moon }))));
  const targets = [...systems.flatMap((s) => s.bodies.map((b) => b.hit)), ...moons.map((m) => m.moon.hit)];
  raycaster.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  let hit = raycaster.intersectObjects(targets, false)[0]?.object;
  if (!hit) {
    // a tap beside the small sphere: the name, the surroundings of the dot, or the Sun
    const near = pickByScreen(x, y, systems, moons);
    if (near === sun) {
      track("sun-click");
      flyInward("Sun");
      return updateCloseupButton();
    }
    hit = near;
  }
  const moon = moons.find((m) => m.moon.hit === hit);
  if (moon) {
    track("moon-click");
    return selectMoon(moon.system, moon.body, moon.moon);
  }
  for (const system of systems) {
    const body = system.bodies.find((b) => b.hit === hit);
    if (body) {
      track("planet-click");
      return selectBody(system, body);
    }
  }
}

// What a finger meant: the name above a body, or a body within 22 pixels (a target of 44), the Sun also anywhere on its disc.
// Returns the hit sphere of a planet or moon, the Sun itself, or nothing.
function pickByScreen(x, y, systems, moons) {
  const list = [...systems.flatMap((s) => s.bodies), ...moons.map((m) => m.moon)].map((b) => ({ found: b.hit, object: b.mesh, label: b.mesh.userData.label }));
  if (systems.includes(solar)) list.push({ found: sun, object: sun, label: solar.starLabel, radius: SUN_RADIUS });
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const pixels = (camera.projectionMatrix.elements[5] * innerHeight) / 2; // pixels of one unit at distance one
  let best = null;
  let bestDistance = 22;
  for (const { found, object, label, radius } of list) {
    if (!object.visible) continue;
    object.getWorldPosition(at);
    const distance = camera.position.distanceTo(at);
    at.project(camera);
    if (at.z < -1 || at.z > 1) continue;
    const px = ((at.x + 1) / 2) * innerWidth;
    const py = ((1 - at.y) / 2) * innerHeight;
    if (label?.visible && label.material.opacity > 0.3) {
      label.getWorldScale(size);
      const h = size.y * pixels; // the names keep their size on the screen; they sit above the body (see labelSprite)
      const w = size.x * pixels * label.userData.textShare;
      if (Math.abs(x - px) <= w / 2 + 8 && Math.abs(y - (py - 0.8 * h)) <= Math.max(h / 2, 16)) return found;
    }
    const disc = radius ? (radius / distance) * pixels : 0;
    const d = Math.max(0, Math.hypot(x - px, y - py) - disc);
    if (d < bestDistance) {
      bestDistance = d;
      best = found;
    }
  }
  return best;
}

function selectBody(system, body, keepView = false) {
  let star;
  let planet;
  if (system === solar) {
    if (body.name === "Earth") ({ star, planet } = EARTH);
    else {
      star = EARTH.star; // the Sun, at the origin
      planet = body.visitor ? visitorPlanet(body) : { pl_name: body.name, solarOther: true, noteKey: body.noteKey };
    }
  } else {
    star = system.star;
    planet = star.planets.find((p) => p.pl_name === body.name);
  }
  leaveCloseup();
  current = { star, system, follow: body.mesh, planet };
  enterCloseup(keepView); // the camera goes straight to the planet that was clicked
  showStory(star, planet);
  buildHabitableMenu(); // moves the highlight, or clears it when the planet is not a candidate
  buildSolarMenu();
}

// A moon: the camera goes to it, the info panel tells its story (moons.js). It is not a planet, so it does not count for the missions.
function selectMoon(system, body, moon) {
  leaveCloseup();
  const planet = { pl_name: moonName(moon.id, lang), solarOther: true, moon: moon.data, moonOf: body.name };
  current = { star: EARTH.star, system, follow: moon.mesh, planet };
  enterCloseup();
  showStory(EARTH.star, planet);
  buildHabitableMenu();
  buildSolarMenu();
}

// The burger button at the top right opens the one menu: the lists (Solar System, habitable candidates, named stars), the tools, the hints,
// the credits and the settings. Every part of it is folded when it opens, so that it starts as a short list.
const burger = document.getElementById("burger");
const infoPanel = document.getElementById("info");
const foldMenus = (panel) => {
  for (const d of panel.querySelectorAll(":scope > details.menu")) d.open = false;
};
function toggleInfo(open = infoPanel.hidden) {
  if (open) foldMenus(infoPanel);
  infoPanel.hidden = !open;
  burger.setAttribute("aria-expanded", String(open));
  document.getElementById("logo").setAttribute("aria-expanded", String(open));
}
// On a phone the burger button is the only menu: it opens the panel with everything in it (see movedMenus). Elsewhere it opens the info window.
// One window at a time: the menu, My Universe, the Info of a planet and the windows of the cards of the dock (the discovery of the day, the
// travel planner) close each other. keep: the one that is opening.
function closeOthers(keep) {
  if (keep !== "menu") toggleInfo(false);
  const searchPanel = document.getElementById("search-panel");
  if (keep !== "search" && searchPanel) searchPanel.hidden = true;
  if (keep !== "universe") auth?.close();
  if (keep !== "info" && storyOpen) {
    storyOpen = false;
    applyStoryVisibility();
  }
  if (keep !== "daily-panel" && !document.getElementById("daily-panel").hidden) document.getElementById("daily-close").click();
  if (keep !== "planner-panel" && !plannerPanel.hidden) togglePlanner(false);
}
burger.addEventListener("click", () => {
  if (infoPanel.hidden) closeOthers("menu");
  toggleInfo();
});
document.getElementById("account-button").addEventListener("click", () => closeOthers("universe"));
// a card of the dock: before its own handler opens its window (capture), the others close
document.getElementById("dock").addEventListener(
  "click",
  (e) => {
    const card = e.target.closest(".dock-card");
    if (card) closeOthers(card.getAttribute("aria-controls") ?? "dock");
  },
  true
);

// On a phone the panel on the left starts folded (the picture is free), the button in its bar opens it. Choosing something from it
// folds it again, so the chosen planet is in view.
const hudPanel = document.getElementById("hud");
const hudToggle = document.getElementById("hud-toggle");
const phone = window.matchMedia("(max-width: 640px)");
function setHudFolded(folded) {
  hudPanel.classList.toggle("collapsed", folded);
  hudToggle.setAttribute("aria-expanded", String(!folded));
  if (phone.matches) burger.setAttribute("aria-expanded", String(!folded));
  layoutView();
}
setHudFolded(false); // the panel on the left is only the logo now
hudToggle.addEventListener("click", () => setHudFolded(!hudPanel.classList.contains("collapsed")));
// One burger menu, in the same order everywhere: the lists and the tools of the panel on the left (Solar System, habitable candidates, named
// stars, tools), then Info, Hints, Credits, Settings. On a phone everything is in the panel on the left, which the burger button opens; on a
// wider screen everything is in the window at the top right, and the panel on the left keeps only the title, the count and the time.
const movedMenus = [...infoPanel.children];
const hudMenus = [...hudPanel.querySelectorAll(":scope > details.menu")];
function placeMenus() {
  const target = infoPanel; // one window at the top right for every screen (the top bar, November 2026)
  if (movedMenus[0].parentElement === target && hudMenus[0].parentElement === target) return;
  for (const node of hudMenus) target.append(node);
  for (const node of movedMenus) {
    node.classList.toggle("from-info", false);
    target.append(node);
  }
  if (phone.matches) toggleInfo(false);
  layoutView();
}
placeMenus();
phone.addEventListener("change", placeMenus);
window.addEventListener("resize", placeMenus);
// The burger menu on a phone is a short list: Info, Hints, Credits, Settings, all folded.
if (phone.matches) for (const d of document.querySelectorAll("details.from-info[open]")) d.open = false;
document.getElementById("info-story").addEventListener("click", () => {
  infoButton.click();
  if (phone.matches) setHudFolded(true);
  else toggleInfo(false); // the menu closes, the story panel opens
});
// Choosing a planet or a star from a list closes the menu, so that it is in view. The check runs before the click reaches the button
// (capture): the button rebuilds its list, and afterwards the clicked element is no longer inside it.
hudPanel.addEventListener(
  "click",
  (e) => {
    if (phone.matches && e.target.closest(".planet-list")) setTimeout(() => setHudFolded(true), 0);
  },
  true
);
infoPanel.addEventListener(
  "click",
  (e) => {
    if (!phone.matches && e.target.closest(".planet-list .views button, #star-list button")) setTimeout(() => toggleInfo(false), 0);
  },
  true
);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !infoPanel.hidden) toggleInfo(false);
});

const langSelect = document.getElementById("lang");
langSelect.value = lang;
const ambient = initAmbient({ getLang: () => lang }); // the sound of space, off until the visitor switches it on
langSelect.addEventListener("change", () => {
  lang = langSelect.value;
  track(`language-${lang}`);
  try {
    localStorage.setItem("lang", lang);
  } catch {
    // not remembered, still switches for this visit
  }
  applyLanguage();
});

const lookSelect = document.getElementById("look");
lookSelect.value = look;
lookSelect.addEventListener("change", () => {
  look = lookSelect.value;
  artUniform.value = look === "artistic" ? 1 : 0;
  try {
    localStorage.setItem("look", look);
  } catch {
    // not remembered, still switches for this visit
  }
  applyLanguage(); // rewrites the note under the story title
});

// Redraws everything that has words in it. The story is rebuilt from the same planet,
// so switching the language while reading keeps the selection.
// The line over the map. The host stars and their planets are from the NASA table; the two Gaia layers put stars
// into the sky that have no known planets, so they are counted apart and only while they are switched on.
function updateCount() {
  const t = UI[lang];
  const extra = (gaiaOn && gaia ? gaia.count : 0) + (deepOn && deep ? deep.count : 0);
  const planets = stars.reduce((n, s) => n + s.planets.length, 0);
  document.getElementById("count").textContent = stars.length
    ? t.count((stars.length + extra + planets).toLocaleString(lang))
    : t.loading;
}

function applyLanguage() {
  const t = UI[lang];
  document.documentElement.lang = lang;
  document.getElementById("hint").textContent = t.hint;
  document.getElementById("speed-title").textContent = t.speedTitle;
  updateSpeedText();
  lookSelect.title = t.lookLabel;
  lookSelect.setAttribute("aria-label", t.lookLabel);
  lookSelect.options[0].textContent = t.look.schematic;
  lookSelect.options[1].textContent = t.look.artistic;
  document.getElementById("scale").textContent = realScale ? t.scaleLinear : t.scaleCompressed;
  updateCount();
  buildHabitableMenu();
  buildSolarMenu();
  updateSolarLabels();
  showGaiaState();
  showDeepState();
  showBackgroundState();
  showOrbitsState();
  buildPlanner();
  stopSpeaking();
  if (current) showStory(current.star, current.planet, true); // a change of language is not a visit
  applyWelcomeTexts();
  explorer?.render();
  auth?.render();
  journal?.render();
  ambient.render();
  dayFlight?.render();
  skyEvents?.render();
  showSkyState();
  sky?.refresh();
  document.getElementById("atlas-open").textContent = (ATLAS_TEXT[lang] ?? ATLAS_TEXT.en).button;
  atlas?.render();
  daily?.render();
}

// A manual drag takes over from a running flight.
controls.addEventListener("start", () => {
  flight = null;
  if (approach) releaseApproach(false);
});

function stepFlight() {
  if (approach) return stepApproach();
  if (!flight || flight.hold) return; // a held flight waits (the first flight, until the pictures are on the graphics card)
  const u = Math.min(1, (performance.now() - flight.start) / (flight.ms ?? FLIGHT_MS));
  const e = u * u * (3 - 2 * u); // smoothstep, soft start and stop
  if (flight.path) {
    // the flight of the discovery trail: first a slow turn towards the target (PATH_TURN ms), the move starting towards its end, slow at
    // the start and the end and fast in the middle (an easing of the fifth power), along the bent curve; at full speed faint streaks
    const ms = performance.now() - flight.start;
    const turn = Math.min(1, ms / flight.turnMs);
    const look = turn * turn * (3 - 2 * turn);
    const m = Math.min(1, Math.max(0, (ms - flight.moveAt) / (flight.ms - flight.moveAt)));
    const move = m < 0.5 ? 16 * m ** 5 : 1 - (-2 * m + 2) ** 5 / 2;
    camera.position.lerpVectors(flight.fromPos, flight.view.position, move).addScaledVector(flight.bend, Math.sin(Math.PI * move));
    // the view turns: its direction is turned step by step from where it looked to where the target is now (not the point moved in a
    // straight line, which can pass right by the camera and flip the view at once); its length follows
    const want = pathTmpB.copy(flight.view.target).sub(camera.position);
    const len = want.length();
    if (flight.back !== undefined && move < 1) {
      // flying backwards: the view stays on the Sun (the Milky Way we leave) and turns round to the target only late in the flight
      const w = THREE.MathUtils.smoothstep(move, flight.back, Math.min(1, flight.back + 0.3));
      if (w < 1) {
        const toSun = pathBackA.set(0, 0, 0).sub(camera.position);
        if (toSun.lengthSq() < 1e-12) toSun.copy(flight.fromTarget).sub(flight.fromPos);
        pathBackM.lookAt(pathBackZero, toSun.normalize(), camera.up);
        pathBackQ1.setFromRotationMatrix(pathBackM);
        pathBackM.lookAt(pathBackZero, pathBackB.copy(want).normalize(), camera.up);
        pathBackQ2.setFromRotationMatrix(pathBackM);
        want.set(0, 0, -1).applyQuaternion(pathBackQ1.slerp(pathBackQ2, w)).multiplyScalar(len);
      }
    }
    if (!flight.look0) flight.look0 = flight.fromTarget.clone().sub(flight.fromPos);
    const len0 = flight.look0.length();
    pathTmpA.copy(flight.look0).normalize();
    pathQ.setFromUnitVectors(pathTmpA, want.normalize());
    pathTmpA.applyQuaternion(pathQ0.identity().slerp(pathQ, look));
    controls.target.copy(camera.position).addScaledVector(pathTmpA, len0 + (len - len0) * look);
    pathWarp = 0.22 * Math.sin(Math.PI * move) ** 4;
    pathKeepSolar = move < 0.88;
    if (u === 1) {
      flight = null;
      pathWarp = 0;
      pathKeepSolar = false;
    }
    return;
  }
  if (flight.view) {
    const around = flight.view.around;
    if (around) {
      // round a body, not through it: the direction from its middle turns, the distance changes evenly
      const d0 = pathTmpA.copy(flight.fromPos).sub(around);
      const d1 = pathTmpB.copy(flight.view.position).sub(around);
      const r = d0.length() + (d1.length() - d0.length()) * e;
      pathQ.setFromUnitVectors(d0.normalize(), d1.normalize());
      camera.position.copy(d0.applyQuaternion(pathQ0.identity().slerp(pathQ, e))).multiplyScalar(r).add(around);
    } else camera.position.lerpVectors(flight.fromPos, flight.view.position, e);
    controls.target.lerpVectors(flight.fromTarget, flight.view.target, e);
    if (u === 1) flight = null;
    return;
  }
  const target = flight.getTarget();
  if (flight.spherical) {
    flightDir.copy(flight.dir0).applyQuaternion(flightQ.identity().slerp(flight.turn, e));
    camera.position.copy(target).addScaledVector(flightDir, flight.r0 + (flight.distance - flight.r0) * e);
  } else {
    const toPos = target.clone().addScaledVector(flight.direction, flight.distance);
    camera.position.lerpVectors(flight.fromPos, toPos, e);
  }
  controls.target.lerpVectors(flight.fromTarget, target, e);
  if (u === 1) flight = null;
}

// The dive into a planet (the visit of an island on the Earth): one flight from wherever the camera is, in an arc round the planet, ever lower,
// to the point of its surface where the island lies, and on without a stop. The camera is still falling when the picture of the island melts
// in over it, and the island's camera starts with the same speed (rate: how fast the height shrinks, as a share of itself per second).
let approach = null;
const APPROACH_TURN = 1.4; // seconds the view turns to the planet before the flight
const APPROACH_EARTH = { lon: -150, lat: 14 }; // the island, as in the picture of the island (rocket3d.js): 150° west, a little north of the equator
const approachPos = new THREE.Vector3();
const approachDir = new THREE.Vector3();
const approachNorth = new THREE.Vector3();
const approachQuat = new THREE.Quaternion();
const approachLocal = new THREE.Vector3();
function approachFrame(a) {
  a.body.mesh.getWorldPosition(approachPos);
  a.body.mesh.getWorldQuaternion(approachQuat);
  const site = a.site ?? APPROACH_EARTH;
  const phi = ((site.lon + 180) * Math.PI) / 180;
  const lat = (site.lat * Math.PI) / 180;
  // the sphere's own map: longitude 0 at +x, east towards -z... as three.js lays a picture on a sphere
  approachLocal.set(-Math.cos(phi) * Math.cos(lat), Math.sin(lat), Math.sin(phi) * Math.cos(lat));
  approachDir.copy(approachLocal).applyQuaternion(approachQuat).normalize();
  approachNorth.set(0, 1, 0).applyQuaternion(approachQuat);
}
function approachPlanet(name, rate = 1.3) {
  let body = solar.bodies.find((b) => b.name === name);
  let moon = null;
  if (!body) {
    // a moon (the Moon, for the moon base): the flight goes to it and lands at its south pole region
    for (const b of solar.bodies) {
      const m = b.moons?.find((x) => x.id === name);
      if (m) moon = { parent: b, moon: m };
    }
    if (!moon) return Promise.resolve({ rate });
    body = { name, mesh: moon.moon.mesh };
  }
  if (approach) releaseApproach(false);
  if (moon) selectMoon(solar, moon.parent, moon.moon);
  else selectBody(solar, body, true); // the story and the menus as for any visit; its own flight is replaced below
  tellOwnStory(); // the workshop is going to open: the text of the place (the Earth as the point of reference of the map) is not read over it
  flight = null;
  document.body.classList.add("diving"); // the shortcut cards step aside while the flight goes down to a workshop
  const mesh = body.mesh;
  const R = mesh.geometry.parameters.radius * mesh.scale.x * (moon ? moon.parent.mesh.scale.x : 1);
  approach = { body, R, site: moon ? { lat: -84, lon: 0 } : null, start: null, minDistance: controls.minDistance, upFrom: new THREE.Vector3(0, 1, 0), fired: false };
  const a = approach;
  mesh.getWorldPosition(approachPos);
  const rel = camera.position.clone().sub(approachPos);
  a.dir0 = rel.clone().normalize();
  const h0 = Math.max(0.3, rel.length() / R - 1); // the height over the surface, in radii
  const END = 0.035; // the height at which the picture of the island is whole (about 220 km)
  const TAIL = 1.5; // seconds the dive goes on at an even speed, while the picture melts in
  const hs = Math.min(END * Math.exp(rate * TAIL), h0 * 0.8);
  a.lnH0 = Math.log(h0);
  a.lnHs = Math.log(hs);
  const span = a.lnH0 - a.lnHs;
  a.T1 = THREE.MathUtils.clamp(2.6 + 0.3 * span, 2.6, 5);
  a.k = Math.min(3, (rate * a.T1) / span);
  a.rate = (a.k * span) / a.T1; // the speed the first part ends with, and the second part keeps
  a.lnHmin = Math.log(0.004);
  a.pos0 = camera.position.clone();
  a.look1 = new THREE.Vector3();
  a.look0 = controls.target.clone().sub(camera.position).normalize(); // where the camera looks now: it first turns to the planet, then it flies
  controls.minDistance = 1e-9;
  return new Promise((resolve) => (a.resolve = resolve));
}
function stepApproach() {
  const a = approach;
  a.start ??= performance.now(); // the clock starts with the first picture, not with the click (the click's own work may take a moment)
  const t = (performance.now() - a.start) / 1000 - APPROACH_TURN;
  approachFrame(a);
  if (t < 0) {
    // first the view turns on the spot, from where it looks now to the planet; the camera stays where it is
    const w = Math.min(1, Math.max(0, 1 + t / APPROACH_TURN));
    const e = w * w * (3 - 2 * w);
    const want = flightDir.copy(approachPos).sub(a.pos0).normalize();
    approachQuat.setFromUnitVectors(a.look0, want);
    const look = a.look1.copy(a.look0).applyQuaternion(flightQ.identity().slerp(approachQuat, e));
    camera.position.copy(a.pos0);
    controls.target.copy(a.pos0).addScaledVector(look, Math.max(a.R, a.pos0.distanceTo(approachPos)));
    a.turn = 0;
    return;
  }
  let lnH;
  let turn = 1;
  if (t < a.T1) {
    const u = t / a.T1;
    const f = -2 * u ** 3 + 3 * u ** 2 + (u ** 3 - u ** 2) * a.k; // slow start, ends with the speed of the dive
    lnH = a.lnH0 + (a.lnHs - a.lnH0) * f;
    const w = Math.min(1, u / 0.8);
    turn = w * w * (3 - 2 * w); // the arc round the planet is done before the last of the way down
  } else {
    lnH = Math.max(a.lnHmin, a.lnHs - a.rate * (t - a.T1));
    if (!a.fired) {
      a.fired = true;
      a.resolve({ rate: a.rate });
    }
  }
  a.turn = turn;
  approachQuat.setFromUnitVectors(a.dir0, approachDir);
  const dir = flightDir.copy(a.dir0).applyQuaternion(flightQ.identity().slerp(approachQuat, turn));
  camera.position.copy(approachPos).addScaledVector(dir, a.R * (1 + Math.exp(lnH)));
  controls.target.copy(approachPos);
  if (!realScale) {
    // the near plane follows the height, so that the planet's face is not cut away
    const near = Math.min(0.01, Math.max(1e-7, a.R * Math.exp(lnH) * 0.3));
    if (Math.abs(near - camera.near) > camera.near * 0.05) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
  }
}
// after the controls: the view turns so that north is up, as the picture of the island has it
function stepApproachRoll() {
  if (!approach) return;
  approachFrame(approach);
  camera.up.copy(approach.upFrom).lerp(approachNorth, approach.turn ?? 0).normalize();
  camera.lookAt(controls.target);
  camera.up.set(0, 1, 0);
}
function releaseApproach(flyOut = true) {
  if (!approach) return;
  controls.minDistance = approach.minDistance;
  approach = null;
  document.body.classList.remove("diving");
  if (!realScale) {
    camera.near = 0.01;
    camera.updateProjectionMatrix();
  }
  camera.up.set(0, 1, 0);
  if (flyOut && current?.follow) enterCloseup(true); // back out to the planet, not a jump
}

// Earth is not in the NASA exoplanet table, so it is added here as the reference point.
// It sits at the origin, which is where the Sun is on the map. One shared object, so the
// menu can tell after a rebuild which entry is selected.
const EARTH = {
  star: { x: 0, y: 0, z: 0, dist_ly: 0, solarSystem: true },
  planet: { pl_name: "Earth", pl_rade: 1, pl_eqt: 255 },
};

function buildHabitableMenu() {
  const items = [];
  for (const star of stars) {
    for (const p of star.planets) if (p.habitable) items.push({ star, planet: p });
  }
  items.sort((a, b) => a.star.dist_ly - b.star.dist_ly);
  // Earth used to head this list as a yardstick. It is not a candidate, and the Solar System has its own menu
  // right above, so the list now holds only what the catalogue calls a candidate.
  document.getElementById("habitable-title").textContent = UI[lang].candidates(items.length);
  const list = document.getElementById("habitable");
  list.replaceChildren();
  for (const { star, planet } of items) {
    const name = document.createElement("span");
    name.textContent = star.solarSystem ? UI[lang].earth : planet.pl_name;
    // No planet type here: every candidate comes out as "rocky" by the radius rule, so the label would
    // say the same thing 37 times. The type is shown in the panel under the title instead.
    const info = document.createElement("small");
    info.textContent = `${star.dist_ly.toFixed(1)} ly · ${planet.radius_calculated ? "≈" : ""}${planet.pl_rade} R⊕ · ${Math.round(planet.pl_eqt)} K`;
    const label = document.createElement("div");
    label.append(name, info);
    const row = document.createElement("div");
    row.className = "row";
    if (current?.planet === planet) row.classList.add("active");
    row.append(label, viewButtons(star, planet));
    const li = document.createElement("li");
    li.append(row);
    list.append(li);
  }
}

// The three views of a body: the planet itself, its star, the whole system. A plain click on the
// name used to jump to the system view, which looked like nothing had happened to the planet.
function viewButtons(star, planet) {
  const views = document.createElement("div");
  views.className = "views";
  const actions = [
    ["viewPlanet", () => current.follow && enterCloseup()],
    [star.solarSystem ? "viewSun" : "viewStar", () => focusStar()],
    ["viewSystem", () => {}],
  ];
  for (const [key, run] of actions) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = UI[lang][key];
    b.addEventListener("click", () => {
      showSystem(star, planet);
      run();
      updateCloseupButton();
      buildSolarMenu(); // Earth is in both lists, so each one has to follow the other
      buildHabitableMenu();
    });
    views.append(b);
  }
  return views;
}

// The atlas: fly to the planets of a host star of a constellation (the name as in the NASA list).
function goToHost(hostname) {
  const star = stars.find((s) => s.hostname === hostname);
  if (!star?.planets.length) return;
  showSystem(star, star.planets[0]);
  updateCloseupButton();
  buildSolarMenu();
  buildHabitableMenu();
}

// Close-up of the star of the system on screen. Its story stays the one of the chosen planet, a star has no text.
function focusStar() {
  current.follow = current.system === solar ? sun : current.system.starMesh;
  if (current.follow) enterCloseup();
}

// The names above the bodies of our own system are written in the language of the page: Merkur and
// Mond in German, Mercury and Moon in English. Exoplanets keep their catalogue names.
function updateSolarLabels() {
  for (const b of solar.bodies) {
    b.mesh.userData.label?.userData.setText(b.name === "Earth" ? UI[lang].earthShort : solarName(b.name, lang));
    for (const moon of b.moons ?? []) moon.mesh.userData.label.userData.setText(moonName(moon.id, lang));
  }
  beltLabel.userData.setText(UI[lang].beltName);
  solar.starLabel.userData.setText(TRAVEL_UI[lang].sun); // "Sonne", not "Sun"
}

// The eight planets of the Solar System, in order from the Sun. Every click shows the Solar System
// and flies to that planet, the same way the candidate list does for an exoplanet system.
function buildSolarMenu() {
  document.getElementById("solar-title").textContent = UI[lang].solarTitle;
  document.getElementById("credits-title").textContent = UI[lang].creditsTitle;
  document.getElementById("hints-title").textContent = UI[lang].hintsTitle;
  updateInfoTexts();
  const list = document.getElementById("solar-list");
  list.replaceChildren();
  for (const body of solar.bodies) {
    const solarBody = SOLAR_BODIES.find((p) => p.name === body.name);
    if (!solarBody) continue; // the Moon is a body too
    const isEarth = body.name === "Earth";
    const planet = isEarth ? EARTH.planet : { pl_name: body.name, solarOther: true, noteKey: body.noteKey };
    const name = document.createElement("span");
    name.textContent = isEarth ? UI[lang].earthShort : solarName(body.name, lang);
    const info = document.createElement("small");
    info.textContent = solarBody.dwarf ? `${UI[lang].dwarfTag} · ${solarBody.au} AU` : `${solarBody.au} AU`;
    const label = document.createElement("div");
    label.append(name, info);
    const row = document.createElement("div");
    row.className = "row";
    if (current?.system === solar && current.planet.pl_name === body.name) row.classList.add("active");
    row.append(label, viewButtons(EARTH.star, planet));
    const li = document.createElement("li");
    li.append(row);
    list.append(li);
  }
  buildVisitorMenu();
  buildStarMenu();
  buildBodyBar();
}

// The real scale makes the planets tiny dots far apart (path 1, "Small bodies, scale and distances"): a bar with the Sun and every body
// of the Solar System. A click flies to it; the camera stands outside its orbit, a little to the side, and looks in at it with the Sun
// behind, so that the distance to the Sun can be seen. The Sun itself is shown from close by.
// The bar is there while the real scale is on and its learning step is open in My Universe: it goes when the panel is closed or the
// step is left.
const bodyBarWanted = () =>
  realScale && !document.getElementById("profile-panel").hidden && !!document.querySelector("#universe-body .learn-task[data-real-scale]");
function syncBodyBar() {
  if (bodyBarWanted() === document.getElementById("body-bar").hidden) buildBodyBar();
}
new MutationObserver(syncBodyBar).observe(document.getElementById("universe-body"), { childList: true, subtree: true });
function buildBodyBar() {
  const bar = document.getElementById("body-bar");
  bar.hidden = !bodyBarWanted();
  if (bar.hidden) return;
  bar.replaceChildren();
  for (const name of ["Sun", ...SOLAR_BODIES.map((p) => p.name)]) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name === "Sun" ? sunLabel() : name === "Earth" ? UI[lang].earthShort : solarName(name, lang);
    if (current?.system === solar ? current.planet.pl_name === name : name === "Sun" && !current) b.classList.add("on");
    b.addEventListener("click", () => {
      track("body-bar");
      flyInward(name);
      buildBodyBar();
    });
    bar.append(b);
  }
}
function flyInward(name) {
  const centre = solar.group.getWorldPosition(new THREE.Vector3());
  if (name === "Sun") {
    leaveCloseup();
    current = null;
    ring.visible = false;
    return flyToView({ target: centre, position: centre.clone().addScaledVector(VIEW_DIRECTION.clone().normalize(), SUN_RADIUS * 5) });
  }
  const body = solar.bodies.find((b) => b.name === name);
  if (!body) return;
  selectBody(solar, body); // its story and the close-up, which follows the planet; its flight is replaced here
  const follow = body.mesh;
  const at = follow.getWorldPosition(new THREE.Vector3());
  const toSun = centre.clone().sub(at).normalize();
  const side = toSun.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  const radius = follow.geometry.parameters.radius * follow.scale.x;
  // The camera stands outside, 55 degrees to the side of the line to the Sun: more of the lit half shows than from straight behind (a dark
  // body like Ceres was nearly black there). It looks between the body and the Sun, nearer the body, so that both are in the picture.
  const far = radius * 6;
  const from = at.clone().addScaledVector(toSun.clone().multiplyScalar(-Math.cos(0.96)).addScaledVector(side, Math.sin(0.96)).add(new THREE.Vector3(0, 0.15, 0)).normalize(), far);
  const look = at.clone().sub(from).normalize().multiplyScalar(1.8).add(centre.clone().sub(from).normalize()).normalize();
  const target = from.clone().addScaledVector(look, far);
  const aim = target.clone().sub(at);
  current.aim = aim;
  startFlight(() => follow.getWorldPosition(new THREE.Vector3()).add(aim), far, from.clone().sub(target).normalize(), false);
}

// The deep Gaia layer: about a million bright stars (G < 11, up to 16,000 light years away) from src/fetch_gaia_bright.py and
// src/build_gaia_bright.py, without the stars of the near layer and the planet hosts. It gives the depth: stars at all distances
// around the camera, so near ones sweep past while far ones stay put when we fly. It uses the same material as the near layer (real
// brightness from the camera distance). A separate switch and file: it is only read when switched on, and it is not offered on
// touch devices and narrow screens, where a million points would be too heavy.
const DEEP_MAG_MIN = -8; // absolute magnitude range of the byte, same as MAG_MIN and MAG_MAX in build_gaia_bright.py
const DEEP_MAG_MAX = 12;
const IS_MOBILE = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 700;
let deep = null;
let deepOn = false;
// Its own copy of the material: a million stars need a lower gain and an exposure that does not open up on the overview, or they
// add up to a white wall (see updateCameraReal).
const deepMaterial = gaiaMaterial.clone();
deepMaterial.uniforms.uGain.value = 0.4;
deepMaterial.uniforms.uMagRange.value.set(DEEP_MAG_MIN, DEEP_MAG_MAX);
deepMaterial.uniforms.uTint.value = 1;
const deepButton = document.getElementById("gaia-deep");
const deepNote = document.getElementById("gaia-deep-note");
if (IS_MOBILE) deepButton.hidden = true;

async function loadDeep() {
  const response = await fetch("data/gaia_deep.bin");
  if (!response.ok) throw new Error(`Deep Gaia file: ${response.status}`);
  const buffer = await response.arrayBuffer();
  const count = buffer.byteLength / 16;
  const xyz = new Float32Array(buffer, 0, count * 3);
  const bytes = new Uint8Array(buffer, count * 12, count * 4);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(xyz, 3));
  geometry.setAttribute("packed", new THREE.BufferAttribute(bytes, 4, true));
  const layer = new THREE.Points(geometry, deepMaterial);
  layer.frustumCulled = false;
  scene.add(layer);
  deep = { points: layer, xyz, bytes, count, drawn: count, slow: 0, frames: 0, timeSum: 0 };
  syncSkyMode();
}

// Quality that follows the speed of the computer. The file is sorted brightest first, so drawing fewer stars drops the faintest.
// Every 8 frames the average frame time is looked at: slower than 33 ms (under 30 frames per second) takes away half of the
// stars, down to 100,000, so a slow computer is back to a smooth picture within a few seconds. It does not come back up by itself, a new switch-on starts again with all of them.
function adaptDeepQuality(dt) {
  if (!deep || !deep.points.visible) return;
  deep.timeSum += dt;
  if (++deep.frames < 8) return;
  const average = deep.timeSum / deep.frames;
  deep.frames = 0;
  deep.timeSum = 0;
  if (average > 0.033 && deep.drawn > 100000) {
    deep.drawn = Math.max(100000, Math.floor(deep.drawn * 0.5));
    deep.points.geometry.setDrawRange(0, deep.drawn);
  }
}

// The picture of the Milky Way behind everything can be switched off, the sky is then black with the stars only.
const backgroundButton = document.getElementById("bg-toggle");
function showBackgroundState() {
  const on = skyWanted;
  backgroundButton.textContent = on ? UI[lang].backgroundOn : UI[lang].backgroundOff;
  backgroundButton.setAttribute("aria-pressed", String(on));
}
backgroundButton.addEventListener("click", () => {
  skyWanted = !skyWanted;
  milkyWay.visible = skyWanted && skyReady && !skyHidden;
  showBackgroundState();
});

// The lines of the planets' orbits (of our system and of every exoplanet system, they share one material) can be switched off; the choice
// is remembered in this browser. The paths of the comets and spacecraft stay, they are not planets.
const orbitsButton = document.getElementById("orbits-toggle");
try {
  orbitLineMaterial.visible = localStorage.getItem("orbits") !== "off";
} catch {
  // no memory of the choice, the orbits stay on
}
function showOrbitsState() {
  const on = orbitLineMaterial.visible;
  orbitsButton.textContent = on ? UI[lang].orbitsOn : UI[lang].orbitsOff;
  orbitsButton.setAttribute("aria-pressed", String(on));
}
orbitsButton.addEventListener("click", () => {
  orbitLineMaterial.visible = !orbitLineMaterial.visible;
  try {
    localStorage.setItem("orbits", orbitLineMaterial.visible ? "on" : "off");
  } catch {
    // not remembered, still works for this visit
  }
  track(orbitLineMaterial.visible ? "orbits-on" : "orbits-off");
  showOrbitsState();
});

function showDeepState(state = deepOn ? "on" : "off") {
  const t = UI[lang];
  deepButton.textContent = { on: t.deepOn, off: t.deepOff, loading: t.deepLoading, failed: t.deepFailed }[state];
  deepButton.setAttribute("aria-pressed", String(deepOn));
  deepNote.hidden = !(deepOn && deep);
  if (deep) deepNote.textContent = t.deepNote(deep.count.toLocaleString(lang));
  updateCount();
}
deepButton.addEventListener("click", async (event) => {
  if (event.isTrusted) track("deep-toggle");
  if (deepOn) {
    deepOn = false;
    if (deep) deep.points.visible = false;
    return showDeepState();
  }
  deepOn = true;
  try {
    if (!deep) {
      showDeepState("loading");
      await loadDeep();
      fadeIn(deepMaterial);
    }
    deep.points.visible = true;
    deep.drawn = deep.count; // start with all of them again
    deep.points.geometry.setDrawRange(0, deep.count);
    showDeepState();
  } catch (error) {
    console.error(error);
    deepOn = false;
    showDeepState("failed");
  }
});

// Filter by discoverer: the stars of the planets that one telescope or observatory found stay bright, all
// others are dimmed. The list holds the places that found at least 30 planets, the most successful first.
const facilitySelect = document.getElementById("facility");
const facilityNote = document.getElementById("facility-note");
function buildFacilityMenu() {
  const counts = new Map();
  for (const star of stars) for (const p of star.planets) if (p.disc_facility) counts.set(p.disc_facility, (counts.get(p.disc_facility) ?? 0) + 1);
  const options = [...counts].filter(([, n]) => n >= 30).sort((a, b) => b[1] - a[1]);
  facilitySelect.replaceChildren(new Option(UI[lang].facilityAll, ""));
  for (const [name, n] of options) facilitySelect.append(new Option(`${name} (${n})`, name));
}
// One function for both filters (discoverer and spectral class), because they share the "match" attribute of the
// star shader: 1 is shown, 0 is dimmed, -1 is hidden (only the spectral filter in "isolate" mode hides).
const spectralModeSelect = document.getElementById("spectral-mode");
const spectralClassSelect = document.getElementById("spectral-class");
const spectralNote = document.getElementById("spectral-note");
function applyFilters() {
  const facility = facilitySelect.value;
  const spectralMode = spectralModeSelect.value;
  const cls = spectralClassSelect.value;
  const match = points.geometry.getAttribute("match");
  let hosts = 0;
  let planets = 0;
  let classHosts = 0;
  let classPlanets = 0;
  let unknown = 0;
  stars.forEach((s, i) => {
    const hits = facility ? s.planets.filter((p) => p.disc_facility === facility).length : 0;
    const facilityOk = !facility || hits > 0;
    if (hits > 0) {
      hosts++;
      planets += hits;
    }
    // A star whose temperature was only assumed (teff_missing) has no class.
    const own = s.teff_missing ? null : spectralClass(s.st_teff);
    if (!own) unknown++;
    const classOk = spectralMode === "off" || own === cls;
    if (spectralMode !== "off" && own === cls) {
      classHosts++;
      classPlanets += s.planets.length;
    }
    match.setX(i, !classOk && spectralMode === "isolate" ? -1 : facilityOk && classOk ? 1 : 0);
  });
  match.needsUpdate = true;
  facilityNote.hidden = !facility;
  facilityNote.textContent = facility ? UI[lang].facilityNote(planets, hosts) : "";
  spectralClassSelect.hidden = spectralMode === "off";
  spectralNote.hidden = spectralMode === "off";
  if (spectralMode !== "off") {
    const range = SPECTRAL.find((c) => c.cls === cls);
    spectralNote.textContent = TRAVEL_UI[lang].spectralNote(
      cls, TRAVEL_UI[lang].spectralRange(range.min, range.max), "", classHosts, classPlanets, unknown
    );
  }
}
// A dot after "Tools" shows that a filter or the measuring is on, also when the menu is closed.
function updateToolsDot() {
  document.getElementById("tools-title").classList.toggle("active", !!facilitySelect.value || spectralModeSelect.value !== "off" || measuring);
}
facilitySelect.addEventListener("change", () => {
  applyFilters();
  updateToolsDot();
});
spectralModeSelect.addEventListener("change", () => {
  applyFilters();
  updateToolsDot();
});
spectralClassSelect.addEventListener("change", applyFilters);

// Search over all stars and planets of the NASA list: type a name, get up to ten hits, nearest star first, with the
// same three buttons as the lists (planet, star, system). The index is made on the first key press.
let searchIndex = null;
const searchInput = document.getElementById("search");
const searchResults = document.getElementById("search-results");
function runSearch() {
  const query = searchInput.value.trim().toLowerCase();
  searchResults.replaceChildren();
  searchResults.hidden = query.length < 2;
  if (query.length < 2) {
    // nothing typed yet: the next events in the sky, so that they are found without knowing their names
    searchResults.hidden = searchSkyEvents("", 3) === 0;
    return;
  }
  trackOnce("search-used");
  searchIndex ??= stars.flatMap((star) =>
    star.planets.length
      ? star.planets.map((planet) => ({ key: `${planet.pl_name} ${star.hostname}`.toLowerCase(), star, planet }))
      : [{ key: star.hostname.toLowerCase(), star, planet: null }] // a star without planets (Alpha Centauri A and B)
  );
  const hits = searchIndex
    .filter((e) => e.key.includes(query))
    .sort((a, b) => {
      const starts = Number(b.key.startsWith(query)) - Number(a.key.startsWith(query));
      return starts || a.star.dist_ly - b.star.dist_ly;
    })
    .slice(0, 10);
  const own = searchOwnSystem(query);
  const happenings = searchHabitable(query) + searchNamedStars(query, 5) + searchSkyEvents(query, 4) + searchDiscoveries(query, 6);
  if (hits.length === 0 && own === 0 && happenings === 0) {
    const none = document.createElement("li");
    none.className = "none";
    none.textContent = UI[lang].noResults;
    searchResults.append(none);
    return;
  }
  for (const { star, planet } of hits) {
    const name = document.createElement("span");
    name.textContent = planet?.pl_name ?? star.hostname;
    const info = document.createElement("small");
    info.textContent = planet ? `${star.hostname} · ${star.dist_ly.toFixed(1)} ${UI[lang].lightYears}` : `${star.dist_ly.toFixed(1)} ${UI[lang].lightYears}`;
    const label = document.createElement("div");
    label.append(name, info);
    const row = document.createElement("div");
    row.className = "row";
    let views;
    if (planet) views = viewButtons(star, planet);
    else {
      views = document.createElement("div");
      views.className = "views";
      const fly = document.createElement("button");
      fly.type = "button";
      fly.textContent = UI[lang].flyTo;
      fly.addEventListener("click", () => showLoneStar(star));
      views.append(fly);
    }
    row.append(label, views);
    const li = document.createElement("li");
    li.append(row);
    searchResults.append(li);
  }
}
// The Sun and the bodies of our own system are not in the catalogue of the other stars: "Mars" found nothing. They come first, by the name
// in the language of the page or the English one. Returns how many rows were added.
function searchOwnSystem(query) {
  const names = [["Sun", TRAVEL_UI[lang].sun], ...solar.bodies.filter((b) => !b.visitor).map((b) => [b.name, b.name === "Earth" ? UI[lang].earthShort : solarName(b.name, lang)])];
  const found = names.filter(([id, name]) => id.toLowerCase().startsWith(query) || name.toLowerCase().startsWith(query));
  for (const [id, name] of found) {
    const li = document.createElement("li");
    const go = document.createElement("button");
    go.type = "button";
    go.className = "own-hit";
    go.textContent = name;
    go.addEventListener("click", () => {
      const body = solar.bodies.find((b) => b.name === id);
      showSystem(EARTH.star, !body || id === "Earth" ? EARTH.planet : { pl_name: id, solarOther: true, noteKey: body.noteKey });
      if (body) selectBody(solar, body); // the close-up, the body in the middle
      else flyInward("Sun");
      updateCloseupButton();
    });
    li.append(go);
    searchResults.append(li);
  }
  return found.length;
}
// The events in the sky and the discoveries are found by the search too.
const SEARCH_GROUPS = {
  en: { sky: "Events in the sky", finds: "Discoveries", stars: "Named stars", all: ["event", "sky"], hab: ["habit"] },
  de: { sky: "Himmelsereignisse", finds: "Entdeckungen", stars: "Benannte Sterne", all: ["ereignis", "himmel"], hab: ["bewohn", "habit"] },
  ja: { sky: "天体イベント", finds: "発見", stars: "名前のある星", all: ["イベント", "天体"], hab: ["ハビタ", "居住"] },
  bg: { sky: "Небесни събития", finds: "Открития", stars: "Именувани звезди", all: ["събити"], hab: ["обита", "насел"] },
};
function searchNamedStars(query, most) {
  const found = GAIA_NAMES.filter((s) => s.name.toLowerCase().includes(query)).slice(0, most);
  return searchGroup((SEARCH_GROUPS[lang] ?? SEARCH_GROUPS.en).stars, found.map((s) => ({ name: s.name, note: `${Math.hypot(s.x, s.y, s.z).toFixed(0)} ${UI[lang].lightYears}`, open: () => flyToNamed(s) })));
}
// "habitable" typed: all the candidates, the nearest first (this was a list of the menu)
function searchHabitable(query) {
  if (!(SEARCH_GROUPS[lang] ?? SEARCH_GROUPS.en).hab.some((word) => query.startsWith(word))) return 0;
  const found = stars.flatMap((star) => star.planets.filter((p) => p.habitable).map((planet) => ({ star, planet }))).sort((a, b) => a.star.dist_ly - b.star.dist_ly);
  searchResults.append(Object.assign(document.createElement("li"), { className: "search-group", textContent: UI[lang].candidates(found.length) }));
  for (const { star, planet } of found) {
    const label = document.createElement("div");
    label.append(Object.assign(document.createElement("span"), { textContent: planet.pl_name }), Object.assign(document.createElement("small"), { textContent: `${star.dist_ly.toFixed(1)} ${UI[lang].lightYears}` }));
    const row = document.createElement("div");
    row.className = "row";
    row.append(label, viewButtons(star, planet));
    const li = document.createElement("li");
    li.append(row);
    searchResults.append(li);
  }
  return found.length;
}
let discoveryList = []; // loaded when the search is opened
function searchGroup(title, rows) {
  if (!rows.length) return 0;
  searchResults.append(Object.assign(document.createElement("li"), { className: "search-group", textContent: title }));
  for (const { name, note, open } of rows) {
    const go = document.createElement("button");
    go.type = "button";
    go.className = "own-hit";
    go.append(Object.assign(document.createElement("span"), { textContent: name }), Object.assign(document.createElement("small"), { textContent: note }));
    go.addEventListener("click", () => {
      closeOthers("found");
      open();
    });
    const li = document.createElement("li");
    li.append(go);
    searchResults.append(li);
  }
  return rows.length;
}
function searchSkyEvents(query, most) {
  const tx = SEARCH_GROUPS[lang] ?? SEARCH_GROUPS.en;
  const all = tx.all.some((word) => query.startsWith(word));
  const found = (skyEvents?.upcoming() ?? []).filter((e) => !query || all || e.words.toLowerCase().includes(query));
  return searchGroup(tx.sky, found.slice(0, all ? 12 : most).map((e) => ({ name: e.title, note: e.when, open: () => skyEvents.show(e.id) })));
}
function searchDiscoveries(query, most) {
  const local = (o) => o?.[lang] ?? o?.en ?? "";
  const found = discoveryList.filter((e) => [local(e.title), local(e.hook), ...(e.aliases ?? [])].some((word) => word.toLowerCase().includes(query)));
  return searchGroup((SEARCH_GROUPS[lang] ?? SEARCH_GROUPS.en).finds, found.slice(0, most).map((e) => ({ name: local(e.hook), note: local(e.title), open: () => universe?.openDiscovery(e.id) })));
}
searchInput.addEventListener("input", runSearch);
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    searchInput.value = "";
    runSearch();
  }
});

// The named stars of the Gaia layer as a list: a click switches the layer on (so the star and its name are
// there) and flies to the star, nearest first.
// A named star of the Gaia layer is only a dot in the layer. When we fly to it, it gets a body of its own: a ball with the glow, the corona and the
// rays, the same size as every host star of the map (the size is not the real one), in the colour of its Gaia entry. It is a system without planets
// and takes the place of the exoplanet system that is shown (there is only one at a time).
// Named stars that are also a host of the NASA list under another name. Luyten's star is GJ 273 (src/transform.py puts the host at the Gaia distance).
const NAMED_HOSTS = { "Luyten's star": "GJ 273" };
// The colour of the Gaia entry that is the named star (the nearest point of the layer), as r, g, b in 0 to 1.
function gaiaColorOf(s) {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < gaia.count; i++) {
    const d = (gaia.xyz[i * 3] - s.x) ** 2 + (gaia.xyz[i * 3 + 1] - s.y) ** 2 + (gaia.xyz[i * 3 + 2] - s.z) ** 2;
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  }
  return [gaia.bytes[best * 4] / 255, gaia.bytes[best * 4 + 1] / 255, gaia.bytes[best * 4 + 2] / 255];
}
function showNamedStar(s, target) {
  if (realScale) {
    // A named star has no data of its own (radius, planets): in the real scale it is a Sun-sized star without planets.
    const hex = new THREE.Color(...gaiaColorOf(s)).getHexString();
    setHome({ hostname: s.name, x: s.x, y: s.y, z: s.z, color: `#${hex}`, st_rad: 1, planets: [] });
    current = null;
    ring.visible = false;
    return;
  }
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < gaia.count; i++) {
    const d = (gaia.xyz[i * 3] - s.x) ** 2 + (gaia.xyz[i * 3 + 1] - s.y) ** 2 + (gaia.xyz[i * 3 + 2] - s.z) ** 2;
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  }
  const color = new THREE.Color(gaia.bytes[best * 4] / 255, gaia.bytes[best * 4 + 1] / 255, gaia.bytes[best * 4 + 2] / 255);
  if (activeExo) disposeSystem(activeExo);
  activeExo = makeSystem({ starName: s.name, starColor: color.getHex(), starRadius: EXO_STAR_RADIUS, planets: [], viewDistance: 0.4 });
  activeExo.group.position.copy(target);
  current = null; // no planet is chosen, the ring and the story have nothing to show
  ring.visible = false;
}

async function flyToNamed(s) {
  if (!gaiaOn) gaiaButton.click();
  for (let i = 0; i < 100 && !gaia; i++) await new Promise((r) => setTimeout(r, 100)); // the layer loads first, its colours are needed
  const host = stars.find((st) => st.hostname === NAMED_HOSTS[s.name]);
  if (host) return showSystem(host, host.planets[0]); // the star has planets in the list, so its system is shown
  leaveCloseup(); // a close-up that follows a planet would pull the camera back
  updateCloseupButton();
  const target = toMapPosition(s, new THREE.Vector3());
  showNamedStar(s, target);
  startFlight(() => target, realScale ? activeExo.viewDistance : 0.4);
}
function buildStarMenu() {
  document.getElementById("stars-title").textContent = UI[lang].starsTitle;
  searchInput.placeholder = UI[lang].searchPlaceholder;
  const keep = facilitySelect.value;
  buildFacilityMenu();
  facilitySelect.value = keep;
  if (keep) facilitySelect.dispatchEvent(new Event("change"));
  if (searchInput.value.trim().length >= 2) runSearch(); // the language changed, the hits get their words again
  const list = document.getElementById("star-list");
  list.replaceChildren();
  const byDistance = [...GAIA_NAMES].sort((a, b) => Math.hypot(a.x, a.y, a.z) - Math.hypot(b.x, b.y, b.z));
  for (const s of byDistance) {
    const name = document.createElement("span");
    name.textContent = s.name;
    const info = document.createElement("small");
    info.textContent = `${Math.hypot(s.x, s.y, s.z).toFixed(0)} ${UI[lang].lightYears}`;
    const label = document.createElement("div");
    label.append(name, info);
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = UI[lang].flyTo;
    button.addEventListener("click", () => flyToNamed(s));
    const views = document.createElement("div");
    views.className = "views";
    views.append(button);
    const row = document.createElement("div");
    row.className = "row";
    row.append(label, views);
    const li = document.createElement("li");
    li.append(row);
    list.append(li);
  }
}

// The spacecraft, comets and interstellar objects, with the same three buttons as the planets.
function buildVisitorMenu() {
  document.getElementById("visitors-title").textContent = UI[lang].visitorsTitle;
  const list = document.getElementById("visitors");
  list.replaceChildren();
  for (const kind of ["spacecraft", "comet", "interstellar"]) {
    for (const body of solar.bodies.filter((b) => b.visitor?.kind === kind)) {
      const name = document.createElement("span");
      name.textContent = body.name;
      const info = document.createElement("small");
      info.textContent = UI[lang].visitorKinds[kind];
      const label = document.createElement("div");
      label.append(name, info);
      const row = document.createElement("div");
      row.className = "row";
      if (current?.system === solar && current.planet.pl_name === body.name) row.classList.add("active");
      row.append(label, viewButtons(EARTH.star, visitorPlanet(body)));
      const li = document.createElement("li");
      li.append(row);
      list.append(li);
    }
  }
}

// The speed slider. The left end is real time. Each step to the right is a little faster, over
// eight powers of ten, up to a hundred million times (one second is about three years).
const speedSlider = document.getElementById("speed");
// The handle is put where the clock really stands, so the value in the HTML can never drift away from timeScale.
speedSlider.value = String((Math.log10(timeScale) / 8) * 100);
const speedText = document.getElementById("speed-text");
const speedElapsed = document.getElementById("speed-elapsed");

function updateSpeedText() {
  const t = UI[lang];
  speedText.textContent = timeScale < 1.5 ? t.realTime : t.rate(duration(timeScale, lang));
  document.getElementById("clock-text").textContent = speedText.textContent;
}
// The chip of the time under the logo opens and closes the slider.
const clockToggle = document.getElementById("clock-toggle");
clockToggle.addEventListener("click", () => {
  const box = document.getElementById("speed-box");
  box.hidden = !box.hidden;
  clockToggle.setAttribute("aria-expanded", String(!box.hidden));
});
// The logo flies back to the view of the start, the Solar System.
const logo = document.getElementById("logo");
const goHome = () => learnShow("view:solar");
// The title is the menu (the arrow says so); the way back to the overview is its first row. The burger button stays in the page, hidden:
// opening and closing the menu still goes through it.
logo.setAttribute("aria-controls", "info");
logo.setAttribute("aria-expanded", "false");
logo.addEventListener("click", () => burger.click());
logo.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), burger.click()));
speedSlider.addEventListener("input", () => {
  timeScale = 10 ** ((speedSlider.value / 100) * 8);
  updateSpeedText();
});

// How much time has passed in the system on screen, written out a few times per second.
let elapsedShownAt = 0;
function updateElapsed(now) {
  if (now - elapsedShownAt < 0.4) return;
  elapsedShownAt = now;
  const system = current?.system ?? solar;
  speedElapsed.textContent = UI[lang].elapsed(duration(system.time * SECONDS_PER_YEAR, lang));
}

// Everything that depends on the mode: the planets (real radius, orbit lines, the Moon), what is hidden in the real scale (asteroid belt,
// dust disc: they are drawn with the squeezed distances), the zone, the stars (a sky), the reach of the controls.
// A body (planet) at its real size in the real scale: the mesh is drawn bigger than it is (so the explanation mode can show it), so it is
// scaled down, and the name above it is scaled up by the same factor so that it keeps its size on the screen.
function applyBodyScale(b, on) {
  const drawn = b.mesh.geometry.parameters.radius;
  const s = on && b.size ? b.size / drawn : 1; // a planet without a known radius keeps the drawn marker
  b.mesh.scale.setScalar(s);
  if (!on) b.hit.scale.setScalar(1);
  for (const label of [b.mesh.userData.label, ...(b.moons ?? []).map((m) => m.mesh.userData.label)]) {
    if (!label) continue;
    label.userData.baseScale ??= label.scale.clone();
    label.scale.copy(label.userData.baseScale).divideScalar(s);
  }
}

// The system of a host star (or the Solar System for null) becomes the home of the real scale, with the sky seen from there.
function setHome(star) {
  realHome = star;
  if (activeExo) {
    disposeSystem(activeExo);
    activeExo = null;
  }
  if (star) {
    activeExo = exoSystem(star);
    stepSystem(activeExo, 0);
  }
  updatePositions(); // the sky of the other stars, seen from the new home
}

const SOLAR_REAL_VIEW = 45 * REAL_K; // the camera distance that shows the whole Solar System in the real scale (Neptune is at 30 AU)
function setRealScale(on) {
  realScale = on;
  realHome = null;
  showNeighborhood(false); // its lines are drawn on the map of the explanation mode
  if (activeExo) {
    disposeSystem(activeExo); // it was built for the other mode
    activeExo = null;
  }
  controls.minDistance = on ? 4e-5 : 0.02;
  solar.viewDistance = on ? SOLAR_REAL_VIEW : 1.5;
  for (const b of solar.bodies) {
    if (!SOLAR_BODIES.some((p) => p.name === b.name)) continue;
    const drawn = b.mesh.geometry.parameters.radius;
    applyBodyScale(b, on);
    for (const moon of b.moons ?? []) moon.distance = (on ? moon.real : moon.orbit) * drawn; // the real distance, or the squeezed one
    if (b.orbitLine) {
      b.orbitLine.geometry.dispose();
      b.orbitLine.geometry = new THREE.BufferGeometry().setFromPoints(planetOrbitPoints(b.name));
    }
  }
  solar.belt.visible = !on;
  beltLabel.visible = !on;
  dustDisc.visible = !on;
  if (solar.zoneMesh) {
    solar.group.remove(solar.zoneMesh);
    solar.zoneMesh.geometry.dispose();
    solar.zoneMesh.material.dispose();
    solar.zoneMesh = null;
  }
  const toMap = (au) => (on ? REAL_K * au : 0.3 * Math.sqrt(au));
  addZone(solar, toMap(sunZone.inner), toMap(sunZone.outer));
  if (!on) {
    camera.near = 0.01;
    camera.updateProjectionMatrix();
    for (const layer of [points, gaia?.points, deep?.points]) layer?.position.set(0, 0, 0);
  }
  updatePositions(); // the stars: positions on the map or a sky
  const scaleButton = document.getElementById("scale");
  scaleButton.textContent = on ? UI[lang].scaleLinear : UI[lang].scaleCompressed;
  scaleButton.setAttribute("aria-pressed", String(on));
  leaveCloseup();
  updateCloseupButton();
  flyTo({ star: EARTH.star, system: solar }); // the camera would be lost otherwise: show the Solar System
  current = null;
  ring.visible = false;
  buildBodyBar();
}
document.getElementById("scale").addEventListener("click", () => setRealScale(!realScale));

// The near plane of the camera: the real scale has planets that are 0.0007 wide next to distances of hundreds of units, so the near plane follows
// the distance to the nearest surface (a fiftieth of it). Also the stars of the sky and the invisible spheres around the planets (for clicks).
const rangeTmp = new THREE.Vector3();
function updateCameraRange() {
  let nearest = realHome ? Infinity : camera.position.length() - SUN_RADIUS;
  const check = (mesh) => {
    const radius = mesh.geometry.parameters.radius * mesh.getWorldScale(rangeTmp).x;
    nearest = Math.min(nearest, camera.position.distanceTo(mesh.getWorldPosition(rangeTmp)) - radius);
  };
  for (const system of [solar, activeExo]) {
    if (!system?.group.visible) continue;
    if (system.starMesh) check(system.starMesh);
    for (const b of system.bodies) {
      if (b.visitor) continue;
      check(b.mesh);
      for (const moon of b.moons ?? []) {
        check(moon.mesh);
        // a moon can be clicked from a little further away than its size: its sphere is at least 0.6 % of the distance to the camera
        const own = moon.mesh.geometry.parameters.radius;
        const d = camera.position.distanceTo(moon.mesh.getWorldPosition(rangeTmp)) / moon.mesh.getWorldScale(moonScaleTmp).x;
        moon.hit.scale.setScalar(Math.max(1, (d * 0.006) / own));
      }
      // A click on a planet must be possible from far away: the hit sphere is at least 1.2 % of the distance to the camera.
      const world = b.mesh.getWorldPosition(rangeTmp);
      const desired = Math.max(b.hit.geometry.parameters.radius * b.mesh.scale.x, camera.position.distanceTo(world) * 0.012);
      b.hit.scale.setScalar(desired / (b.hit.geometry.parameters.radius * b.mesh.scale.x));
    }
  }
  const near = Math.min(0.01, Math.max(2e-6, 0.02 * Math.max(nearest, 0)));
  if (Math.abs(near - camera.near) > camera.near * 0.05) {
    camera.near = near;
    camera.updateProjectionMatrix();
  }
}
const moonScaleTmp = new THREE.Vector3();
// The stars of the real scale are a sky around the camera: the layers move with it.
function followSky() {
  for (const layer of [points, gaia?.points, deep?.points]) layer?.position.copy(camera.position);
  if (gaia) {
    for (const { sprite, star } of gaia.labels) toMapPosition(star, sprite.position).add(camera.position);
  }
}

// Out of the way while the ship flies, back when it has landed. The wait makes the arrival read in two steps:
// first the system itself, then the lines that explain it.
const SOFT_OUT = 0.6; // seconds to fade out when a trip sets off
const SOFT_WAIT = 2; // seconds of quiet after the landing before anything comes back
const SOFT_IN = 2; // seconds of the fade back in
let softWanted = 1; // 1 shows the lines and the zone, 0 hides them
let softAt = 0; // the fade back in starts at this time (seconds), never before
// A trip that was aimed at a planet lands at the system first and then goes on to the planet. Both the step to the
// planet and the lines coming back wait for a time, and the lines wait for the camera to have arrived as well: they
// belong to the last position of the film, not to the stop in between.
const PLANET_WAIT = 1.2; // seconds the system is held before the camera goes on to the planet
let planetAt = 0; // when to go on to the planet, 0 if there is nothing to go on to
let softAfterFlight = false; // the lines wait for the camera to come to rest
function hideSoft() {
  softWanted = 0;
  planetAt = 0;
  softAfterFlight = false;
}
function showSoft(now, wait = 0) {
  softWanted = 1;
  softAt = now + wait;
}
function stepSoft(now, dt) {
  // The last leg of the film: on to the planet, and only when the camera stands still do the lines come back.
  if (planetAt && now >= planetAt) {
    planetAt = 0;
    if (current?.follow) {
      enterCloseup();
      updateCloseupButton();
      softAfterFlight = true;
    } else showSoft(now, SOFT_WAIT);
  }
  if (softAfterFlight && !flight) {
    softAfterFlight = false;
    showSoft(now, SOFT_WAIT);
  }
  if (softWanted === 0) SOFT_FADE.value = Math.max(0, SOFT_FADE.value - dt / SOFT_OUT);
  else if (now >= softAt) SOFT_FADE.value = Math.min(1, SOFT_FADE.value + dt / SOFT_IN);
}

const trackTmp = new THREE.Vector3();
const ZERO_AIM = new THREE.Vector3();
let lastFrame = performance.now() / 1000;
// At the start the asteroid belt comes in only when the camera stands still, not while the first view is still settling. It comes in once,
// over 1.5 s, and stays.
const beltIntro = { done: false, still: 0, last: new THREE.Vector3(), fadeFrom: 0 };
function stepBeltIntro(now) {
  if (beltIntro.done) return;
  const u0 = solar.belt.material.uniforms.uFade;
  const parts = solar.belt.material.uniforms.uParts.value;
  const zone = solar.zoneMesh?.material.uniforms.uShow;
  if (!beltIntro.fadeFrom && u0.value >= 1) return void ((beltIntro.done = true), (lineShow.intro = 1)); // reduced motion: shown at once
  if (zone && !beltIntro.fadeFrom) zone.value = 0;
  const moved = camera.position.distanceToSquared(beltIntro.last) > 1e-6 * Math.max(1, camera.position.lengthSq());
  beltIntro.last.copy(camera.position);
  if (moved || flight) beltIntro.still = now;
  if (!beltIntro.fadeFrom) {
    if (now - beltIntro.still > 0.6) beltIntro.fadeFrom = now;
    return;
  }
  // the names, then the asteroid belt in three parts, then the habitable zone, half a second apart
  const since = now - beltIntro.fadeFrom;
  const come = (after) => THREE.MathUtils.smoothstep(since, after, after + 0.9);
  u0.value = come(0);
  parts.set(come(0.5), come(1), come(1.5));
  if (zone) zone.value = come(2);
  lineShow.intro = come(2.8); // the paths last
  if (since >= 3.8) beltIntro.done = true;
}
// At the black hole the green habitable zones are off for that while: seen on the way past, one of them filled half the screen. They come
// back as the settings say once the black hole is left.
let holeHidZones = false;
function stepHoleZones() {
  const atHole = !!sgrA || !!activeExo?.hole;
  if (!atHole && !holeHidZones) return;
  holeHidZones = atHole;
  for (const s of [solar, activeExo]) if (s?.zoneMesh) s.zoneMesh.visible = !atHole && zoneOn && !quiet && !(closeup && current?.system === s);
}
// Close to a planet the lines of the orbits are gone; on the way back out to the whole system they come back. It goes by the distance, so
// that zooming out with the wheel or two fingers brings them back too.
function stepOrbitsAway() {
  let want = 1;
  const follow = closeup && current?.follow;
  if (follow?.geometry?.parameters?.radius) {
    const radius = follow.geometry.parameters.radius * follow.scale.x * (follow.userData.moon ? follow.parent.scale.x : 1);
    want = THREE.MathUtils.smoothstep(camera.position.distanceTo(controls.target) / radius, 14, 40);
  }
  const u = orbitLineMaterial.uniforms.uAway;
  u.value += (want - u.value) * 0.12;
}

// A scene of the island (rocket, Moon base, station, workshops) is a black layer over the whole page. The map behind it is not seen, but drawing it
// went on (4x smoothing, a float image, glow): on a phone two such scenes at once were more than the graphics card holds, and the scene of the Moon
// flight broke off. So while the layer is whole (not while it melts in or out) the map waits. The look is checked four times a second only.
let coverCheck = 0;
let covered = false;
let mapReleased = false;
function mapCovered(now) {
  if (now - coverCheck > 0.25) {
    coverCheck = now;
    const layer = document.querySelector(".island");
    // (the map must go on while a scene still waits for the dive from the map: it melts in only at its end. On a phone the black layer between the
    // flight and the Moon counts as cover too.)
    covered = PHONE_GPU ? !!(layer || document.querySelector(".island-bridge")) : !!layer && getComputedStyle(layer).opacity === "1";
    if (covered && PHONE_GPU && !mapReleased) releaseMap();
    // the scene is gone: the map does not put all its pictures on the graphics card in one picture (that was the moment a phone gave up when the Moon
    // base was closed); it wakes one picture at a time and keeps waiting until the last one is up
    if (covered) goneAt = 0;
    if (!covered && mapReleased) {
      if (!goneAt) goneAt = now;
      if (!wakeQueue) wakeQueue = [...released];
      if (now - goneAt < 0.7) covered = true; // (the scene that closed is given a moment to leave the memory first)
      else if (wakeQueue.length && now - wakeAt > 0.1) {
        wakeAt = now;
        // about two big pictures (8 million pixels) per step, the small ones together
        for (let budget = 8e6; wakeQueue.length && budget > 0; ) {
          const t = wakeQueue.shift();
          budget -= t.image.width * t.image.height;
          try {
            renderer.initTexture(t);
          } catch {}
        }
      }
      if (wakeQueue.length) covered = true;
      else (wakeQueue = null), (mapReleased = false), (released = []);
    }
  }
  return covered;
}
let wakeQueue = null;
let goneAt = 0;
let wakeAt = 0;
let released = [];
// the pictures and the drawing images of the map are taken off the graphics card (not out of the page): three.js puts them on again when they are used
function releaseMap() {
  mapReleased = true;
  wakeQueue = null;
  const seen = new Set();
  const drop = (t) => {
    if (!t?.isTexture || seen.has(t) || t.isRenderTargetTexture) return;
    seen.add(t);
    t.dispose();
  };
  scene.traverse((o) => {
    for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
      for (const k in m) drop(m[k]);
      for (const u of Object.values(m.uniforms ?? {})) drop(u?.value);
    }
  });
  drop(scene.background);
  drop(scene.environment);
  released = [...seen].filter((t) => t.image?.width); // (the pictures with real content: they come back one by one)
  composer.renderTarget1.dispose();
  composer.renderTarget2.dispose();
}
let menuStop = null;
function animate() {
  stepOrbitsAway();
  requestAnimationFrame(animate);
  // the menu ("Mein Universum") on a phone: the map behind it is not drawn (it was drawn at full size with bloom and 4x smoothing under the list,
  // and the page was closed by the system there); the log of the memory runs while the menu is open
  const menuOpen = PHONE_GPU && !!document.getElementById("profile-panel") && !document.getElementById("profile-panel").hidden;
  if (menuOpen && !menuStop) menuStop = memWatch("menu", renderer);
  else if (!menuOpen && menuStop) (menuStop(), (menuStop = null));
  if (menuOpen) {
    lastFrame = performance.now() / 1000;
    return;
  }
  if (window.__hero?.open) return; // the first screen (hero.js) covers the map: nothing to draw behind it
  if (mapCovered(performance.now() / 1000)) {
    lastFrame = performance.now() / 1000; // (so the first frame after it has a small step)
    return;
  }
  const now = performance.now() / 1000;
  const dt = Math.min(0.1, now - lastFrame); // capped so a background tab does not make a big jump
  lastFrame = now;
  // The constellations are right only as seen from the Sun: not in the real scale and not while a ship flies somewhere else.
  if (sky) {
    const shown = !realScale && !(trip && trip.phase !== "done" && trip.phase !== "route");
    sky.show({ zodiac: skyZodiac && shown, others: skyOthers && shown, focus: shown });
  }
  stepSystem(solar, dt);
  if (activeExo) stepSystem(activeExo, dt);
  stepTrip(now);
  stepWarp(dt);
  stepMotionBlur(dt);
  stepSoft(now, dt);
  stepLines(dt);
  stepDrift(now);
  stepTourAnim(now);
  if (realScale) {
    updateCameraRange();
    followSky();
  }
  milkyWay.position.copy(camera.position);
  sunRays.quaternion.copy(camera.quaternion); // the sheet faces the camera
  sunRays.material.uniforms.uTime.value = now;
  sun.visible = sunReady && !(realScale && realHome) && !(exhibit && EXHIBITS[exhibit.name].hideSun); // some pictures of the Sun stand in its place // in the home system of another star the Sun is just a star of the sky
  sunRays.visible = sun.visible && camera.position.length() > SUN_RADIUS * 2.5;
  sunGlow.visible = sun.visible;
  if (activeExo?.rays) {
    // The streamers of the star of the system that is open, the same sheet as the Sun's
    activeExo.rays.quaternion.copy(camera.quaternion);
    activeExo.rays.material.uniforms.uTime.value = now;
    activeExo.rays.visible = camera.position.distanceTo(activeExo.group.position) > activeExo.starMesh.geometry.parameters.radius * 2.5;
  }
  updateCameraReal();
  updateCorona(sun);
  updateCorona(activeExo?.starMesh);
  updateElapsed(now);
  // Planets live inside a group that sits at the star, so the world position is needed.
  // A system without any usable planet falls back to the star itself.
  if (current) (current.follow ?? current.system.group).getWorldPosition(ring.position);
  placeInfoButton();
  updatePlaceCard();
  stepFlight();
  if (closeup && !flight && !approach) {
    // After the flight the camera and its target move with the planet, so the view stays on it
    // while the user can still turn around it with the mouse.
    // (aim: a close-up that looks a little beside the planet, see flyInward)
    const delta = current.follow.getWorldPosition(trackTmp).add(current.aim ?? ZERO_AIM).sub(controls.target);
    camera.position.add(delta);
    controls.target.add(delta);
  }
  stepView(now);
  stepKeys(dt);
  controls.update();
  stepJumpRoll(now, dt);
  stepApproachRoll();
  stepNebula(now, dt);
  stepSgrA(now, dt);
  stepCrab(now);
  stepExhibit(now);
  extras?.step(now);
  stepFadeIn();
  stepBeltIntro(now);
  stepHoleZones();
  declutterLabels();
  adaptDeepQuality(dt);
  composer.render();
}

// Keyboard: W and S fly forward and back, A and D sideways, Q and E down and up, the arrow keys turn the
// view on the spot, Shift is four times faster. The speed follows the distance between camera and target,
// so it is slow close to a planet and fast on the overview. It moves camera and target together, the
// orbit controls of the mouse keep working. A flight or a close-up that is following a planet is ended by it.
const keys = new Set();
const KEY_TURN_SPEED = 1.2; // radians per second
const MOVE_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE"]);
const TURN_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);
const keyForward = new THREE.Vector3();
const keyRight = new THREE.Vector3();
const keyMove = new THREE.Vector3();

window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // Not while the user types or chooses in a form control, the arrow keys belong to it then.
  if (e.target instanceof HTMLElement && e.target.matches("input, select, textarea, [contenteditable]")) return;
  if (!MOVE_KEYS.has(e.code) && !TURN_KEYS.has(e.code)) return;
  keys.add(e.code);
  e.preventDefault(); // otherwise the arrow keys also scroll the panel
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => keys.clear());

function stepKeys(dt) {
  if (keys.size === 0) return;
  if (flight) flight = null;
  if (trip) trip.follow = false; // the keys take over from the ship
  if (closeup) {
    leaveCloseup(); // the close-up follows the planet and would pull the camera back
    updateCloseupButton();
  }
  const offset = controls.target.clone().sub(camera.position);
  const distance = Math.max(offset.length(), 1e-4);
  keyForward.copy(offset).divideScalar(distance);

  // Turning: the camera stays where it is and the target swings around it.
  const yaw = ((keys.has("ArrowLeft") ? 1 : 0) - (keys.has("ArrowRight") ? 1 : 0)) * KEY_TURN_SPEED * dt;
  const pitch = ((keys.has("ArrowUp") ? 1 : 0) - (keys.has("ArrowDown") ? 1 : 0)) * KEY_TURN_SPEED * dt;
  if (yaw !== 0 || pitch !== 0) {
    keyRight.crossVectors(keyForward, camera.up).normalize();
    const dir = keyForward.clone();
    dir.applyAxisAngle(camera.up, yaw);
    // Stop short of looking straight up or down, where the view would flip over.
    const turned = dir.clone().applyAxisAngle(keyRight, pitch);
    if (Math.abs(turned.y) < 0.995) dir.copy(turned);
    controls.target.copy(camera.position).addScaledVector(dir, distance);
    keyForward.copy(dir);
  }

  // Moving: camera and target together.
  keyMove.set(0, 0, 0);
  keyRight.crossVectors(keyForward, camera.up).normalize();
  if (keys.has("KeyW")) keyMove.add(keyForward);
  if (keys.has("KeyS")) keyMove.sub(keyForward);
  if (keys.has("KeyD")) keyMove.add(keyRight);
  if (keys.has("KeyA")) keyMove.sub(keyRight);
  if (keys.has("KeyE")) keyMove.add(camera.up);
  if (keys.has("KeyQ")) keyMove.sub(camera.up);
  if (keyMove.lengthSq() > 0) {
    // The speed follows the distance to whatever we are looking at: slow next to a planet, fast on the overview.
    // Shift is four times that. A second control for a fixed speed in c sat in the planner and only doubled the
    // one above it, so it is gone.
    const speed = Math.max(distance * 0.4, 0.02) * (shiftHeld ? 4 : 1);
    keyMove.normalize().multiplyScalar(speed * dt);
    camera.position.add(keyMove);
    controls.target.add(keyMove);
  }
}
let shiftHeld = false;
window.addEventListener("keydown", (e) => (shiftHeld = e.shiftKey));
window.addEventListener("keyup", (e) => (shiftHeld = e.shiftKey));

// ---------------------------------------------------------------------------------------------------------
// Travel planner, stage 1: planet to planet in the Solar System. The ship leaves the start planet where it is
// now and flies a straight line at constant speed to the place where the target will be on arrival (intercept
// course, solveIntercept in travel.js). Gravity is ignored, and the ship does not start with the speed of the
// start planet. The positions are the real ones from planetPosition. The path is worked out in AU and then drawn
// through mapEcliptic, so on the squeezed map the straight line is curved (a note says so).
let trip = null; // { jd0, days, o, d, beta, kind, ... } while a trip is set up
const planFrom = document.getElementById("plan-from");
const planTo = document.getElementById("plan-to");
const planSpeed = document.getElementById("plan-speed");
const planKind = document.getElementById("plan-kind");
const planGo = document.getElementById("plan-go");
const planRoute = document.getElementById("plan-route");
const planStop = document.getElementById("plan-stop");
const plannerPanel = document.getElementById("planner-panel");
const plannerOpen = document.getElementById("dock-plan"); // the button of the travel planner is in the dock
const tripHud = document.getElementById("trip-hud");
function togglePlanner(open = plannerPanel.hidden) {
  plannerPanel.hidden = !open;
  plannerOpen.setAttribute("aria-expanded", String(open));
  if (open) trackOnce("planner-open");
}
plannerOpen.addEventListener("click", () => togglePlanner());
document.getElementById("planner-close").addEventListener("click", () => togglePlanner(false));
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !plannerPanel.hidden) togglePlanner(false);
});
// A finished trip and a route that only lies on the map are both closed, not stopped: nothing is running.
const stopLabel = () => (trip?.phase === "done" || trip?.phase === "route" ? TRAVEL_UI[lang].close : TRAVEL_UI[lang].stop);
const routeLabel = () => (trip?.phase === "route" ? TRAVEL_UI[lang].routeHide : TRAVEL_UI[lang].route);

// Candidate zone switch (settings).
const zoneButton = document.getElementById("zone-toggle");
function showZoneState() {
  zoneButton.textContent = zoneOn ? TRAVEL_UI[lang].zoneOn : TRAVEL_UI[lang].zoneOff;
  zoneButton.setAttribute("aria-pressed", String(zoneOn));
}
zoneButton.addEventListener("click", () => {
  zoneOn = !zoneOn;
  showZoneState();
  for (const s of [solar, activeExo]) if (s?.zoneMesh) s.zoneMesh.visible = zoneOn && !quiet && !(closeup && current?.system === s);
});
const planResult = document.getElementById("plan-result"); // the running line: phase, progress, messages
const tripTitle = document.getElementById("trip-title");
// The line over the picture that says what the ship is doing. It is its own element, not part of the box, and it
// disappears a few seconds after the landing. The switch in the settings turns it off for good.
const caption = document.getElementById("flight-caption");
const CAPTION_STAY = 6; // seconds the last line stays after the arrival
let captionsOn = true;
let captionTimer = 0;
function showCaption(text, fadeAfter = 0) {
  clearTimeout(captionTimer);
  if (!captionsOn || !text) return hideCaption();
  // A long caption would cover the picture: it shows only its first sentence, small, at the top, with an ⓘ; a click or tap opens the
  // whole text, another closes it (toggleCaption). On every screen (on a phone first, since November 2026 everywhere).
  const compact = text.length > 120;
  caption.classList.toggle("compact", compact);
  caption.classList.remove("open", "chip");
  caption.removeAttribute("aria-label");
  caption.dataset.full = compact ? text : "";
  caption.dataset.short = compact ? `${(text.match(/^.*?(?:[.;:](?=\s|$)|。)/)?.[0] ?? text.slice(0, 100)).trim()}` : "";
  caption.textContent = compact ? caption.dataset.short : text;
  caption.hidden = false;
  caption.classList.remove("away");
  // Sits on the box with the figures and is exactly as wide as it, so the two read as one thing.
  caption.style.bottom = compact ? "auto" : `${tripHud.hidden ? 20 : tripHud.offsetHeight + 12}px`;
  caption.style.width = tripHud.hidden ? "" : `${tripHud.offsetWidth}px`;
  // My Universe open at the right (a wide screen): the line sits in the middle of the free part, not half under the panel
  const panel = document.getElementById("profile-panel");
  const panelLeft = !panel.hidden && window.innerWidth > 640 ? panel.getBoundingClientRect().left : 0;
  caption.style.left = panelLeft ? `${panelLeft / 2}px` : "";
  caption.style.maxWidth = panelLeft ? `${Math.min(520, panelLeft - 32)}px` : "";
  if (fadeAfter) captionTimer = setTimeout(() => caption.classList.add("away"), fadeAfter * 1000);
}
// The note on a picture of a discovery (what is measured, what is painted): no text over the picture, only a small ⓘ at the edge that opens it
function showPictureNote(text) {
  if (text) return hideCaption(); // switched off for now (the notes stay in the code)
  showCaption(text);
  if (caption.hidden) return;
  caption.classList.add("compact", "chip");
  caption.dataset.full = text;
  caption.dataset.short = "ⓘ";
  caption.textContent = "ⓘ";
  caption.setAttribute("aria-label", text);
  caption.style.bottom = caption.style.left = caption.style.width = caption.style.maxWidth = "";
}
function toggleCaption() {
  if (!caption.classList.contains("compact")) return;
  const open = caption.classList.toggle("open");
  caption.textContent = open ? caption.dataset.full : caption.dataset.short;
  clearTimeout(captionTimer); // an opened caption stays until it is closed or the next one comes
  caption.classList.remove("away");
}
caption.addEventListener("click", toggleCaption);
function hideCaption() {
  clearTimeout(captionTimer);
  caption.hidden = true;
  caption.classList.remove("away");
  caption.textContent = "";
}
const tripKpis = document.getElementById("trip-kpis");
// A message without a trip (an unknown place, two times the same one): the box only holds that one line.
function showTripMessage(text) {
  tripTitle.textContent = "";
  tripKpis.replaceChildren();
  planResult.textContent = text;
  tripHud.hidden = false;
}
const planView = document.getElementById("plan-view");
planView.value = "ego"; // first person is the default
const LIGHT_SECONDS_PER_AU = LIGHT_MINUTES_PER_AU * 60;
const PLAN_COLOR = 0x7fe3ff;

const ship = new THREE.Group();
const shipGlow = starGlow(PLAN_COLOR, 1);
ship.add(shipGlow);
const shipLine = new THREE.Line(
  new THREE.BufferGeometry(),
  new THREE.LineBasicMaterial({ color: PLAN_COLOR, transparent: true, opacity: 0.85 })
);
const shipTarget = new THREE.Sprite(
  new THREE.SpriteMaterial({ map: ringTexture(), sizeAttenuation: false, depthTest: false, transparent: true, color: PLAN_COLOR })
);
shipTarget.scale.set(0.05, 0.05, 1);
for (const o of [ship, shipLine, shipTarget]) {
  o.visible = false;
  o.frustumCulled = false;
  scene.add(o); // not in the Solar System group: that one is hidden from far away, and a trip may go to a star
}

// Keeps the selection of a menu over a rebuild of its entries (a language change writes the labels again).
function fillSelect(select, entries, fallback) {
  const keep = select.value || fallback;
  select.replaceChildren(...entries.map(([value, text]) => new Option(text, value)));
  if (entries.some(([value]) => value === keep)) select.value = keep;
}

function buildPlanner() {
  const t = TRAVEL_UI[lang];
  document.getElementById("planner-title").textContent = t.title;
  document.getElementById("plan-from-label").textContent = t.from;
  document.getElementById("plan-to-label").textContent = t.to;
  document.getElementById("plan-speed-label").textContent = t.speed;
  document.getElementById("plan-view-label").textContent = t.view;
  planView.options[0].textContent = t.viewThird;
  planView.options[1].textContent = t.viewEgo;
  document.getElementById("plan-note-title").textContent = t.noteTitle;
  document.getElementById("plan-note").replaceChildren(
    ...t.note.map((line) => {
      const p = document.createElement("p");
      p.className = "hint";
      p.textContent = line;
      return p;
    })
  );
  planGo.textContent = t.go;
  planRoute.textContent = routeLabel();
  planStop.title = stopLabel();
    for (const id of ["plan-from-pick", "plan-to-pick"]) {
    document.getElementById(id).textContent = t.pick;
    document.getElementById(id).title = t.pickTitle;
  }
  document.getElementById("tools-title").textContent = t.tools;
  document.getElementById("plan-swap").title = t.swap;
  document.getElementById("plan-swap").setAttribute("aria-label", t.swap);
  document.getElementById("pick-hint-text").textContent = t.pickHint;
  document.getElementById("pick-cancel").textContent = t.cancel;
  document.getElementById("settings-title").textContent = t.settings;
  document.getElementById("profile-settings-title").textContent = t.settings;
  showZoneState();
  showCaptionState();
  applyStoryVisibility();
  fillPlaces();
  fillSelect(planSpeed, SPEEDS.map((v) => [v.id, t.speedLabel[v.id]]), "parker");
  showPlanKind();
  if (stars.length) renderTripLists();
  spectralModeSelect.options[0].textContent = t.spectralMode.off;
  spectralModeSelect.options[1].textContent = t.spectralMode.highlight;
  spectralModeSelect.options[2].textContent = t.spectralMode.isolate;
  document.getElementById("measure").textContent = measuring ? t.measureStop : t.measure;
  measurePlanButton.textContent = t.useMeasure;
  if (points) applyFilters();
  showMeasure();
  if (trip) showTripResult();
}

function showPlanKind() {
  const speed = SPEEDS.find((v) => v.id === planSpeed.value);
  planKind.textContent = TRAVEL_UI[lang].kind[speed.kind];
  planKind.classList.toggle("plan-fiction", speed.kind === "fiction" || speed.kind === "limit");
}
planSpeed.addEventListener("change", showPlanKind);

// recommended and saved trips under the planner (trips.js). Places are kept by their English or catalogue name, so a change of language fits
let tripLists = null;
function renderTripLists() {
  const english = (text) => {
    const place = resolvePlace(text);
    if (!place) return null;
    return place.kind === "planet" ? place.name : place.kind === "exo" ? place.planet.pl_name : place.star === SUN_POINT ? "Sun" : place.star.hostname;
  };
  tripLists ??= initTrips({
    box: document.getElementById("plan-trips"),
    getLang: () => lang,
    current: () => {
      const from = english(planFrom.value);
      const to = english(planTo.value);
      return from && to && from !== to ? { from, to, speed: planSpeed.value } : null;
    },
    apply: (t) => {
      const from = resolvePlace(t.from);
      const to = resolvePlace(t.to);
      if (!from || !to || !SPEEDS.some((v) => v.id === t.speed)) return;
      planFrom.value = placeLabel(from);
      planTo.value = placeLabel(to);
      planSpeed.value = t.speed;
      showPlanKind();
      planGo.scrollIntoView({ block: "nearest" });
    },
    label: (name) => {
      const place = resolvePlace(name);
      return place ? placeLabel(place) : name;
    },
    speedLabel: (id) => TRAVEL_UI[lang].speedLabel[id] ?? id,
  });
  tripLists.render();
}

const captionButton = document.getElementById("caption-toggle");
function showCaptionState() {
  const t = TRAVEL_UI[lang];
  captionButton.textContent = captionsOn ? t.captionsOn : t.captionsOff;
  captionButton.setAttribute("aria-pressed", String(captionsOn));
}
try {
  captionsOn = localStorage.getItem("captions") !== "off";
} catch {
  // no memory of the choice, the captions stay on
}
captionButton.addEventListener("click", () => {
  captionsOn = !captionsOn;
  try {
    localStorage.setItem("captions", captionsOn ? "on" : "off");
  } catch {
    // not remembered, still works for this visit
  }
  if (!captionsOn) hideCaption();
  showCaptionState();
});

const fmt = (value, digits = 2) => value.toLocaleString(lang, { maximumFractionDigits: digits });

// One figure of the trip: the word on top, the number below, and a second line where there is a second way of
// saying the same thing (parsecs, light travel time).
function kpiCell(label, value, sub, warn = false) {
  const cell = document.createElement("div");
  const title = document.createElement("span");
  title.className = "kpi-label";
  title.textContent = label;
  const number = document.createElement("span");
  number.className = "kpi-value";
  number.textContent = value;
  cell.append(title, number);
  if (sub) {
    const under = document.createElement("span");
    // A warning (the speed is invented) sits in the small line and in the colour the planner uses for it. The
    // number itself stays a plain number: "1,000 c (FICTIONAL)" in one line reads like a unit of measurement.
    under.className = warn ? "kpi-sub plan-fiction" : "kpi-sub";
    under.textContent = sub;
    cell.append(under);
  }
  return cell;
}

// The box at the bottom: the two places as a heading, then distance, speed and travel time side by side. What
// the clock on board says is a sentence, not a number, so it sits underneath. The line below that one is the
// running commentary of the film and is written by stepTrip.
function showTripResult() {
  const t = TRAVEL_UI[lang];
  const seconds = trip.days * 86400;
  tripTitle.textContent = t.between(placeLabel(trip.from), placeLabel(trip.to));
  let value;
  let sub;
  if (trip.mode === "star") {
    const ly = trip.distanceAu * LY_PER_AU;
    value = t.lightYears(fmt(ly, 2));
    sub = t.parsec(fmt(ly / 3.2616, 2));
  } else {
    value = t.au(fmt(trip.distanceAu));
    sub = t.lightTravel(duration(trip.distanceAu * LIGHT_SECONDS_PER_AU, lang));
  }
  const fiction = trip.kind === "fiction" || trip.kind === "limit";
  // in the box a multiple of c stays short ("1 c", not "1 c (speed of light)"): the long name is in the menu of the planner
  let speedName = t.speedLabel[trip.speedId].replace(t.fictionTag, "").trim();
  if (trip.speedId.startsWith("c")) speedName = speedName.replace(/\s*[(（][^)）]*[)）]/, "").trim();
  const cells = [
    kpiCell(t.distance, value, sub),
    kpiCell(t.speed, speedName, fiction ? t.fictionTag : "", fiction),
    kpiCell(t.travelTime, duration(seconds, lang), t.film(fmt(trip.film ?? filmSeconds(seconds), 0))),
  ];
  // Below the speed of light the clock on board runs slower, and that is worth a figure of its own. At it and
  // above it there is nothing to show but a sentence about why there is nothing, so the figure is left out.
  if (trip.beta < 1) {
    cells.push(kpiCell(t.boardLabel, duration(boardSeconds(seconds, trip.beta), lang), t.gamma(fmt(lorentz(trip.beta), 3))));
  }
  tripKpis.replaceChildren(...cells);
}
const planetLabel = (name) => (name === "Earth" ? UI[lang].earthShort : solarName(name, lang));

// Where a trip can start or end: a planet, the Sun or any host star of the list. The two boxes are text fields
// with a list of suggestions, because a menu of 4,800 stars would be too long to use.
const planPlaces = document.getElementById("plan-places");
const measurePlanButton = document.getElementById("measure-plan");
let starByName = null;
let planetByName = null;
const sunLabel = () => TRAVEL_UI[lang].sun;
function resolvePlace(text) {
  const q = text.trim().toLowerCase();
  if (!q) return null;
  const planet = SOLAR_BODIES.find((p) =>
    [p.name, ...Object.keys(UI).map((l) => solarName(p.name, l)), ...(p.name === "Earth" ? Object.values(UI).map((u) => u.earthShort) : [])].some(
      (n) => n.toLowerCase() === q
    )
  );
  if (planet) return { kind: "planet", name: planet.name };
  if (q === "sun" || Object.values(TRAVEL_UI).some((u) => u.sun.toLowerCase() === q)) return { kind: "star", star: SUN_POINT };
  if (!realScale && (q === "sagittarius a*" || q === "sgr a*")) return { kind: "star", star: SGR_STAR };
  starByName ??= new Map(stars.map((s) => [s.hostname.toLowerCase(), s]));
  const star = starByName.get(q);
  if (star) return { kind: "star", star };
  // An exoplanet: the trip goes to its star, and the planet gets its close-up on arrival.
  planetByName ??= new Map(stars.flatMap((s) => s.planets.map((p) => [p.pl_name.toLowerCase(), { kind: "exo", star: s, planet: p }])));
  return planetByName.get(q) ?? null;
}
function placeLabel(place) {
  if (place.kind === "planet") return planetLabel(place.name);
  if (place.kind === "exo") return place.planet.pl_name;
  return place.star === SUN_POINT ? sunLabel() : place.star.hostname;
}
// Fills the suggestions, writes the defaults (Earth to Mars) and, after a change of language, writes a planet or
// the Sun again in the new language.
function fillPlaces() {
  const names = [
    ...SOLAR_BODIES.map((p) => planetLabel(p.name)),
    sunLabel(),
    ...stars.map((s) => s.hostname),
    ...stars.flatMap((s) => s.planets.map((p) => p.pl_name)),
    SGR_STAR.hostname,
  ];
  planPlaces.replaceChildren(...names.map((n) => new Option("", n)));
  for (const [input, fallback] of [[planFrom, "Earth"], [planTo, "Mars"]]) {
    const place = resolvePlace(input.value) ?? { kind: "planet", name: fallback };
    input.value = placeLabel(place);
  }
}
planFrom.addEventListener("focus", () => planFrom.select());
planTo.addEventListener("focus", () => planTo.select());
measurePlanButton.addEventListener("click", () => {
  planFrom.value = measureA.hostname;
  planTo.value = measureB.hostname;
  plannerPanel.hidden = false;
});

// Texts and the habitable zone off while the ship flies, on again afterwards (the story panel comes back as it was, or
// with the story of the target when the trip ends there).
function setQuiet(on) {
  if (on === quiet) return;
  quiet = on;
  applyStoryVisibility();
  for (const s of [solar, activeExo]) if (s?.zoneMesh) s.zoneMesh.visible = zoneOn && !on && !(closeup && current?.system === s);
}

// The trip sets the time speed so that it can be watched; at the end (or on Stop) the speed of the user is back.
function restoreTimeSpeed() {
  timeScale = trip.saved.timeScale;
  speedSlider.value = String((Math.log10(timeScale) / 8) * 100);
  updateSpeedText();
}

let tripAbort = null; // a leg of the flight of the day under way: told when its trip is stopped on the way
function clearTrip() {
  const abort = tripAbort;
  tripAbort = null;
  showSoft(performance.now() / 1000); // a stopped trip brings them straight back, there is nothing to land on
  // A route that was only drawn never touched the clock, so there is nothing to put back.
  if (trip && !trip.arrived && trip.tookClock) restoreTimeSpeed(); // only a trip that took the clock gives it back
  setQuiet(false);
  setNear(0.01);
  leaveEgo();
  trip = null;
  ambient.jumpSound("stop");
  afterTrip = null; // a trip stopped on the way: no story afterwards
  tripTarget = null; // the target system goes back to the normal rule: drawn when the camera is near it
  for (const o of [ship, shipLine, shipTarget]) o.visible = false;
  planRoute.textContent = routeLabel();
  tripHud.hidden = true;
  planResult.textContent = "";
  hideCaption();
  tripTitle.textContent = "";
  tripKpis.replaceChildren();
  warp = 0;
  abort?.(); // the flight of the day ends with its trip
}
planStop.addEventListener("click", clearTrip);

// Works out the course between the two places and draws it: the line over the map, the ring at the target and the
// numbers in the box at the bottom. Both buttons of the planner start here. Returns false, with the reason in the
// box, when the two places do not make a trip.
function planCourse() {
  const t = TRAVEL_UI[lang];
  const from = resolvePlace(planFrom.value);
  const to = resolvePlace(planTo.value);
  if (!from || !to) {
    showTripMessage(t.unknown);
    return;
  }
  if (placeLabel(from) === placeLabel(to)) {
    showTripMessage(t.same);
    return;
  }
  const speed = SPEEDS.find((v) => v.id === planSpeed.value);
  const jd0 = JD_AT_LOAD + solar.time * 365.25;
  // The time speed of the user, put back when the trip ends. A second trip started during a first one keeps the first value.
  const saved = trip && !trip.arrived ? trip.saved : { timeScale };
  const beta = speed.kms / C_KMS;
  let o;
  let d;
  let days;
  let mode;
  if (from.kind === "planet" && to.kind === "planet") {
    // Planet to planet: both move, so the ship aims at the place where the target will be (AU, ecliptic).
    mode = "solar";
    // a planet from its row of the table, a dwarf planet from its elements
    const where = (name, jd) => (DWARF_ORBITS[name] ? bodyPosition(DWARF_ORBITS[name], jd) : planetPosition(ORBITS.planets[ELEMENT_ROW[name]], jd));
    o = where(from.name, jd0);
    const hit = solveIntercept(o, (jd) => where(to.name, jd), jd0, beta * C_AU_PER_DAY);
    if (!hit) {
      showTripMessage(t.none);
      return;
    }
    d = hit.arrive;
    days = hit.days;
  } else {
    // Stars are treated as standing still and a planet counts as the Sun (light years, the axes of the data), so
    // the time is just distance over speed: 1 c is one light year per year.
    mode = "star";
    const at = (place) => (place.kind === "planet" ? SUN_POINT : place.star);
    const a = at(from);
    const b = at(to);
    if (a === b) {
      showTripMessage(t.same); // two planets of one star, or a planet of ours and the Sun: no trip between them
      return;
    }
    o = { x: a.x, y: a.y, z: a.z };
    d = { x: b.x, y: b.y, z: b.z };
    days = (Math.hypot(d.x - o.x, d.y - o.y, d.z - o.z) * 365.25) / beta;
  }
  const unit = mode === "solar" ? 1 : 1 / LY_PER_AU; // positions in AU for the trip data, light years become AU here
  trip = {
    jd0, days, o, d, beta, kind: speed.kind, speedId: speed.id, follow: true, arrived: false, mode, from, to, saved,
    distanceAu: Math.hypot(d.x - o.x, d.y - o.y, d.z - o.z) * unit,
  };
  // Between planets of one system the ship stops in front of the target planet. Otherwise the hyperspace runs from the edge of the
  // start system to the edge of the target system (the points 2 and 3 of the film), see edgePoints.
  trip.uStart = 0;
  trip.uEnd = mode === "solar" ? stopFraction() : 1;
  trip.real = realScale && mode === "star";
  // A trip to another star in the explanation mode: its system is built during the flight, see buildTripTarget.
  trip.showTarget = !realScale && mode === "star" && !!starOfPlace(to);
  trip.targetBuilt = false;
  if (trip.real) realTripSetup();
  else {
    if (mode === "star") edgePoints();
    else trip.uStart = startFraction();
    trip.p2 = tripMap(lerp3(trip.o, trip.d, trip.uStart), new THREE.Vector3());
    trip.routeMap = tripMap(trip.o, new THREE.Vector3()).distanceTo(tripMap(trip.d, new THREE.Vector3())); // the length of the route on the map
  }
  trip.log = realScale && mode === "solar"
    ? { ca: TRIP_CLEAR * placeRadius(from), cb: TRIP_CLEAR * placeRadius(to), D: tripMap(o, new THREE.Vector3()).distanceTo(tripMap(d, new THREE.Vector3())) }
    : null; // variant B, see logDistance
  setNear(0.002);
  drawTrip();
  for (const obj of [shipLine, shipTarget]) obj.visible = true;
  tripHud.hidden = false; // the planner closes, a small box at the bottom keeps the numbers
  togglePlanner(false);
  leaveCloseup();
  updateCloseupButton();
  ring.visible = false; // the ring would mark the start planet
  showTripResult();
  return true;
}

planGo.addEventListener("click", () => {
  if (!planCourse()) return;
  const t = TRAVEL_UI[lang];
  const { days, from } = trip;
  ship.visible = true;
  planStop.title = stopLabel();
  // The trip is a short film: the start is in view (intro), the ship turns towards the target (turn), jumps into
  // hyperspace (jump), flies (cruise) and comes out at the target (exit), where the target gets its view (done).
  // The cruise is made watchable: its time speed is set so that it takes trip.film seconds on the screen, longer for a
  // longer trip (filmSeconds in travel.js; never slower than real time). Before it the clock runs in real time, so the planets stay where the course was worked out.
  // Between planets the ship rides on the clock of the world: the course is aimed at the place where the target
  // will be, so the clock has to run fast enough for the target to get there while we watch. Between stars it does
  // not: the course only has the two stars in it, and winding the clock forward would make every planet in sight
  // race around its star for no reason. There the film simply runs for trip.film seconds of real time.
  trip.tookClock = trip.mode === "solar"; // mode itself is a local of planCourse
  trip.film = filmSeconds(days * 86400); // the longer the real trip, the longer the film (travel.js)
  if (trip.tookClock) {
    trip.watchScale = Math.min(1e8, Math.max(1, (days * 86400) / trip.film));
    timeScale = 1;
    speedSlider.value = "0";
    updateSpeedText();
  }
  showTripResult();
  planResult.textContent = ""; // how the film works is in the planner, under "How the trip is worked out"
  trip.phase = "intro";
  track(`trip-start-${trip.mode}`);
  tourEnd(); // a trip ends the tour
  trip.phaseStart = performance.now() / 1000;
  trip.warpTarget = 0;
  showPlace(from);
});

// The same course without the film: the line stays on the map and the camera is left to the user, who flies it with
// the keys. Pressing the button again takes the line away. Nothing is hidden and the clock keeps the speed it had,
// because there is no flight to watch.
planRoute.addEventListener("click", () => {
  if (trip?.phase === "route") {
    clearTrip();
    return;
  }
  if (!planCourse()) return;
  trip.phase = "route";
  trip.follow = false;
  planStop.title = stopLabel();
  planRoute.textContent = routeLabel();
  planResult.textContent = TRAVEL_UI[lang].routeNote;
  showPlace(trip.from); // the start comes into view, from there the keys take over
});

// The edge of a system on the map: the Solar System (Neptune is at 1.64) and the exoplanet systems (up to 1.6) are
// drawn about this big. On a short route the edges are at most a third of it, so they do not run into each other.
// How far from the middle of the start object the ship starts and from the middle of the target it stops, in radii of the object as drawn
// (1.5 first, 5 % more after a first test: still a bit too close).
const TRIP_CLEAR = 1.575;
const SYSTEM_EDGE = 1.8;
// The outer orbit as drawn for an exoplanet system, worked out like in exoSystem (without building it).
function exoOuter(star) {
  const layout = exoLayout(star);
  if (!layout.au.length) return layout.unknownOrbit;
  return Math.max(0.15, ...layout.au.map((a) => layout.orbitOf(a)));
}
// How far out the edge of a system is: a bit beyond its outer orbit, so the ship comes out of hyperspace just outside of the system.
function edgeOf(place) {
  if (place.kind === "planet" || place.star === SUN_POINT) return SYSTEM_EDGE; // the Solar System, Neptune is at 1.64
  return Math.min(SYSTEM_EDGE, Math.max(0.3, 1.5 * exoOuter(place.star)));
}
function edgePoints() {
  const a = tripMap(trip.o, new THREE.Vector3());
  const b = tripMap(trip.d, new THREE.Vector3());
  const room = 0.35 * a.distanceTo(b); // on a short route the two edges must not run into each other
  const edgeA = Math.min(edgeOf(trip.from), room);
  const edgeB = Math.min(edgeOf(trip.to), room);
  const p = new THREE.Vector3();
  trip.uStart = 0;
  trip.uEnd = 1;
  for (let k = 0; k <= 2000; k++) {
    if (tripMap(lerp3(trip.o, trip.d, k / 2000), p).distanceTo(a) >= edgeA) {
      trip.uStart = k / 2000;
      break;
    }
  }
  for (let k = 2000; k >= 0; k--) {
    if (tripMap(lerp3(trip.o, trip.d, k / 2000), p).distanceTo(b) >= edgeB) {
      trip.uEnd = k / 2000;
      break;
    }
  }
}

// Where the ship is before it flies out of the start system: a planet leaves from its own place, a star or the Sun from its centre.
const homeTmp = new THREE.Vector3();
function homePosition(out) {
  if (trip.mode === "solar") return out.copy(trip.p2); // already 1.5 radii from the planet, see startFraction
  // To and between stars: from the place of the start object (a planet of ours or of a system leaves from its own place), moved
  // 1.5 radii out on the side of the route, so the ship and the camera behind it never sit inside the object.
  const base = trip.from.kind !== "star" && current?.follow ? current.follow.getWorldPosition(out) : trip.real ? out.set(0, 0, 0) : tripMap(trip.o, out);
  homeDir.copy(trip.p2).sub(base).normalize();
  return out.addScaledVector(homeDir, TRIP_CLEAR * placeRadius(trip.from));
}
const homeDir = new THREE.Vector3();
// Between planets of one system the line starts in the middle of the start planet. The ship starts where the line is 1.5 radii from it.
function startFraction() {
  const a = tripMap(trip.o, new THREE.Vector3());
  const p = new THREE.Vector3();
  const clear = TRIP_CLEAR * placeRadius(trip.from);
  if (realScale) return Math.min(0.5, clear / a.distanceTo(tripMap(trip.d, p))); // exactly, see stopFraction
  for (let k = 0; k <= 2000; k++) {
    if (tripMap(lerp3(trip.o, trip.d, k / 2000), p).distanceTo(a) >= clear) return k / 2000;
  }
  return 0;
}

// The ship stops three quarters of a diameter (1.5 radii from the centre) in front of the target and does not fly through it. The diameter is the one drawn
// on the map (a planet of the Solar System, the Sun, or a host star, which is drawn with the same size for all stars).
// The result is the share of the way where the ship stops. The times and distances shown are to the target itself.
// The drawn radius of a place of the trip: the planet as drawn, the Sun, or a host star.
function placeRadius(place) {
  if (place.kind === "exo") {
    const body = activeExo?.bodies.find((b) => b.name === place.planet.pl_name);
    if (body) return body.mesh.geometry.parameters.radius * body.mesh.scale.x;
  }
  if (place.kind === "planet") {
    const mesh = solar.bodies.find((b) => b.name === place.name).mesh;
    return mesh.geometry.parameters.radius * mesh.scale.x;
  }
  if (realScale && place.star !== SUN_POINT) return (place.star.st_rad ?? 1) * SUN_RADIUS; // the real radius of the host star
  return place.star === SUN_POINT ? SUN_RADIUS : drawnStarRadius(place.star.st_rad);
}
function stopFraction() {
  const radius = placeRadius(trip.to);
  const target = tripMap(trip.d, new THREE.Vector3());
  const p = new THREE.Vector3();
  // The real scale is a straight line, and a planet is tiny against the 2000 steps of the search below (a step is longer than the
  // stopping distance), so the share is worked out exactly.
  if (realScale) return Math.max(0.5, 1 - (radius * TRIP_CLEAR) / tripMap(trip.o, p).distanceTo(target));
  for (let k = 2000; k >= 1; k--) {
    if (tripMap(lerp3(trip.o, trip.d, k / 2000), p).distanceTo(target) >= radius * TRIP_CLEAR) return k / 2000;
  }
  return 0.5;
}

// The real scale between stars (the stars are light years apart): the start system is the home of the first part of the film, the target
// system the home of the last part, and the hyperspace is the cut between them. p2 and p3 are the edges of the two systems in their own
// frames (the ship leaves the start system towards the target star and arrives at the target system from the side of the start star).
const ZERO3 = new THREE.Vector3();
const SOLAR_REAL_EDGE = 600; // map units, a bit beyond Neptune (516)
const starOfPlace = (place) => (place.kind === "planet" || place.star === SUN_POINT ? null : place.star);
function realEdge(place) {
  const star = starOfPlace(place);
  if (!star) return SOLAR_REAL_EDGE;
  const au = star.planets.filter((p) => p.pl_orbper || p.pl_orbsmax).map((p) => (p.pl_orbper ? Math.cbrt((star.st_mass ?? 1) * (p.pl_orbper / 365.25) ** 2) : p.pl_orbsmax));
  return Math.max(1.5 * Math.max(0, ...au) * REAL_K, 40 * (star.st_rad ?? 1) * SUN_RADIUS, 1);
}
function realTripSetup() {
  trip.dirLocal = new THREE.Vector3(trip.d.x - trip.o.x, trip.d.z - trip.o.z, -(trip.d.y - trip.o.y)).normalize(); // scene axes
  trip.fromStar = starOfPlace(trip.from);
  trip.toStar = starOfPlace(trip.to);
  trip.p2 = trip.dirLocal.clone().multiplyScalar(realEdge(trip.from));
  trip.p3 = trip.dirLocal.clone().multiplyScalar(-realEdge(trip.to));
  trip.ringStart = trip.dirLocal.clone().multiplyScalar(realEdge(trip.from) * 1.6);
  trip.frame = "start";
  trip.routeMap = trip.p2.length() * 2;
  if (realHome !== trip.fromStar) setHome(trip.fromStar); // the start system is shown first
}
// The ring marks where the target is. Between planets the course ends where the planet was meant to be, but the clock goes on at the speed
// of the user (restored at the arrival), so in the exit the planet has moved on: the ring and the ship follow the planet itself.
const centerTmp = new THREE.Vector3();
const liveTmp = new THREE.Vector3();
const liveD = new THREE.Vector3();
const shiftTmp = new THREE.Vector3();
function liveShift(out) {
  const body = solar.bodies.find((b) => b.name === trip.to.name);
  return out.copy(body.mesh.getWorldPosition(liveTmp)).sub(tripMap(trip.d, liveD));
}
const ringPosition = (out) => {
  if (trip.real) return out.copy(trip.frame === "start" ? trip.ringStart : ZERO3);
  tripMap(trip.d, out);
  return trip.mode === "solar" && trip.phase === "exit" ? out.add(liveShift(shiftTmp)) : out;
};

// Positions of the trip are AU (ecliptic) for a trip between planets and light years (data axes) for the rest.
const tripMap = (p, out) => (trip.mode === "solar" ? mapEcliptic(p, out) : toMapPosition(p, out));
const lerp3 = (o, d, u) => ({ x: o.x + (d.x - o.x) * u, y: o.y + (d.y - o.y) * u, z: o.z + (d.z - o.z) * u });
// The straight line of the trip through the squeezed map (so it is curved) all the way to the ring at the target. The ship
// stops a little before it (see stopFraction), the line shows the whole route.
function drawTrip() {
  // Real scale between stars: no line along the light years, only a short line from the star to the ring in the direction of the target.
  const line = trip.real
    ? [new THREE.Vector3(), trip.ringStart.clone()]
    : Array.from({ length: 161 }, (_, k) => tripMap(lerp3(trip.o, trip.d, k / 160), new THREE.Vector3()));
  shipLine.geometry.dispose();
  shipLine.geometry = new THREE.BufferGeometry().setFromPoints(line);
  ringPosition(shipTarget.position);
  return line;
}

// First person: the camera sits at the ship and looks along the flight direction (the direction of the curved
// line on the map). The mouse looks around from there (the orbit target is a little ahead of the camera, so the
// camera turns almost in place), zoom is off. Third person is the camera that follows the ship from outside.
let egoOn = false;
const egoLast = new THREE.Vector3();
const egoAhead = new THREE.Vector3();
const egoOffset = new THREE.Vector3(); // the offset of the camera from the ship at the start, see startOffset
const egoOffsetNow = new THREE.Vector3(); // the part of it that is still in effect
function enterEgo(u) {
  egoOn = true;
  flight = null;
  ringPosition(egoAhead).sub(ship.position); // looks at the blue ring of the target
  egoAhead.normalize();
  const offset = u < 0.02 ? startOffset(egoAhead, offsetTmp) : offsetTmp.set(0, 0, 0); // only a start in first person gets the offset
  egoOffset.copy(offset);
  egoOffsetNow.copy(offset);
  egoAhead.multiplyScalar(controls.minDistance * 1.5);
  egoLast.copy(ship.position);
  camera.position.copy(ship.position).add(offset);
  controls.target.copy(camera.position).add(egoAhead);
  controls.enableZoom = false;
  ship.visible = false; // the camera sits inside its glow
}
function leaveEgo() {
  if (!egoOn) return;
  egoOn = false;
  controls.enableZoom = true;
  if (trip) ship.visible = true;
}
// Where the camera goes while the ship turns: in the ship (first person) or behind it (third person), looking along the route.
const turnFrom = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
const poseTmp = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
const aheadTmp = new THREE.Vector3();
const offsetTmp = new THREE.Vector3();
const rightTmp = new THREE.Vector3();
const upTmp = new THREE.Vector3();
// First person starts with the start object at the lower right of the picture: the camera sits 1.3 radii of
// the object away, a bit to the left, above and behind it, and looks along the route. When the ship speeds up
// the object falls behind. "forward" is the unit vector along the route.
function startOffset(forward, out) {
  // Seen from the centre of the start object (radius R) the camera sits 3R behind it, 1.2R to the left and 0.9R above, so the object
  // is ahead of it at the lower right. The ship starts 1.5R ahead of the centre, so relative to the ship the camera is 4.5R behind. The
  // camera keeps this offset while the ship flies away, and it passes the object at 1.5R from its middle: beside it, never through it.
  const R = placeRadius(trip.from);
  rightTmp.crossVectors(forward, camera.up);
  if (rightTmp.lengthSq() < 1e-6) rightTmp.set(1, 0, 0);
  rightTmp.normalize();
  upTmp.crossVectors(rightTmp, forward);
  return out.copy(forward).multiplyScalar(-(3 + TRIP_CLEAR) * R).addScaledVector(rightTmp, -1.2 * R).addScaledVector(upTmp, 0.9 * R);
}
function tripPose(pose) {
  ringPosition(aheadTmp).sub(ship.position).normalize(); // first person looks at the blue ring of the target
  if (planView.value === "ego") {
    pose.pos.copy(ship.position).add(startOffset(aheadTmp, offsetTmp));
    pose.target.copy(pose.pos).addScaledVector(aheadTmp, controls.minDistance * 1.5);
  } else if (trip.mode === "solar") {
    // Behind, above and a bit to the side of the ship, so the start planet is not between the camera and the ship.
    rightTmp.crossVectors(aheadTmp, camera.up).normalize();
    upTmp.crossVectors(rightTmp, aheadTmp);
    offsetTmp.copy(aheadTmp).multiplyScalar(-0.6).addScaledVector(rightTmp, 0.5).addScaledVector(upTmp, 0.5).normalize().multiplyScalar(followBack());
    pose.pos.copy(ship.position).add(offsetTmp);
    pose.target.copy(ship.position);
  } else {
    pose.pos.copy(ship.position).addScaledVector(aheadTmp, -0.35);
    pose.target.copy(ship.position);
  }
}

// Variant B of the real scale, a trip between two planets. At real distances (1.5 AU is 65,000 planet radii) a flight at a constant speed
// is either an endless nothing or a blink at the planets. So the distance from the nearer planet grows and shrinks by the same factor
// every second (a zoom): the ship leaves the start planet slowly and fast, covers the middle in a rush and slows down again towards the target,
// where it stops 1.575 radii from the planet. Only the picture is a zoom, the clock and the planets run as they really do, so the target
// is where it was worked out to be when the time is up. r is the distance of the ship from the start planet, over the line to the target.
function logDistance(t, { ca, cb, D }) {
  return t < 0.5 ? ca * (D / 2 / ca) ** (2 * t) : D - cb * (D / 2 / cb) ** (2 * (1 - t));
}
// The camera sits this far from the ship: a quarter of the distance to the nearer planet, but at least 4 radii of it (and at most a tenth of the route).
function logBack() {
  const { D } = trip.log;
  const r = trip.logR ?? trip.log.ca;
  const fromNear = r < D - r;
  return Math.min(0.1 * D, Math.max(0.25 * Math.min(r, D - r), 4 * placeRadius(fromNear ? trip.from : trip.to)));
}
// The same for the explanation mode, where a route between two planets is a third of a map unit: a camera 0.35 behind the ship would
// sit at the start planet at the end. Never more than 0.35, a quarter of the distance to the nearer planet, at least 4 radii of it.
const backTmp = new THREE.Vector3();
function followBack() {
  if (trip.log) return logBack();
  const dFrom = ship.position.distanceTo(tripMap(trip.o, backTmp));
  const dTo = ship.position.distanceTo(ringPosition(backTmp));
  return Math.min(0.35, Math.max(0.25 * Math.min(dFrom, dTo), 4 * placeRadius(dFrom < dTo ? trip.from : trip.to)));
}

// The system at the end of a trip to another star, built while the ship is still far out. It only replaces the
// system of the start once the camera has left it behind (further than EXO_SHOW, where it would stop being drawn
// anyway), so nothing disappears in front of the viewer. Only one exoplanet system exists at a time.
function buildTripTarget() {
  const star = starOfPlace(trip.to);
  if (activeExo?.star === star) {
    tripTarget = activeExo; // already in the sky, it only has to keep being drawn from far away
    trip.targetBuilt = true;
    return;
  }
  // Nothing is thrown away while it is still on the screen: the old system goes when the camera has left it behind.
  if (activeExo && camera.position.distanceTo(activeExo.group.position) < EXO_SHOW) return;
  trip.targetBuilt = true;
  if (activeExo) {
    disposeSystem(activeExo);
    if (current?.system === activeExo) {
      current = null; // it pointed at the system that was just thrown away
      ring.visible = false;
    }
  }
  activeExo = tripTarget = exoSystem(star);
  tripTarget.group.position.copy(toMapPosition(star, new THREE.Vector3()));
  stepSystem(tripTarget, 0);
}

function stepView(now) {
  if (!trip || trip.phase === "intro" || trip.phase === "done" || trip.phase === "route") return;
  if (trip.phase === "turn") {
    tripPose(poseTmp);
    const u = Math.min(1, (now - trip.phaseStart) / TRIP_TURN);
    const e = u * u * (3 - 2 * u);
    camera.position.lerpVectors(turnFrom.pos, poseTmp.pos, e);
    controls.target.lerpVectors(turnFrom.target, poseTmp.target, e);
    return;
  }
  if (planView.value === "ego") {
    if (!egoOn) enterEgo(trip.phase === "cruise" ? Math.min(1, Math.max(0, (JD_AT_LOAD + solar.time * 365.25 - trip.jd0) / trip.days)) : 0);
    // Camera and target move with the ship, so the mouse look stays as the user left it.
    const delta = shipTmp.copy(ship.position).sub(egoLast);
    // The offset of the start melts away: the camera slides into the path of the ship (the normal first person view) and stays there.
    // Between stars that happens during the first tenth of the hyperspace part. Between planets of one system the camera first has to
    // be past the start planet (6 radii from the start), then it takes a tenth of the route, at least 4 radii.
    let melt;
    if (trip.mode === "solar") {
      const R = placeRadius(trip.from);
      const m0 = 6 * R;
      const m1 = Math.max(m0 + 4 * R, 0.1 * trip.routeMap);
      melt = Math.min(1, Math.max(0, (ship.position.distanceTo(trip.p2) - m0) / (m1 - m0)));
    } else melt = Math.min(1, (trip.share ?? 0) / 0.1);
    const keep = 1 - melt * melt * (3 - 2 * melt);
    offsetTmp.copy(egoOffset).multiplyScalar(keep);
    delta.add(offsetTmp).sub(egoOffsetNow);
    egoOffsetNow.copy(offsetTmp);
    camera.position.add(delta);
    // First person always looks at the blue ring of the target. The route is curved on the squeezed map, so the direction along the
    // route is not the direction of the target; the streaks of the hyperspace run out of the ring then (see stepWarp).
    ringPosition(aheadTmp).sub(camera.position).normalize();
    controls.target.copy(camera.position).addScaledVector(aheadTmp, controls.minDistance * 1.5);
    egoLast.copy(ship.position);
    return;
  }
  if (egoOn) {
    leaveEgo();
    startFlight(() => ship.position.clone(), 0.4); // back out to the view from outside
  }
  if (trip.follow && !flight) {
    // The camera stays with the ship, the same way the close-up stays with a planet.
    const delta = shipTmp.copy(ship.position).sub(controls.target);
    camera.position.add(delta);
    controls.target.add(delta);
    if (trip.mode === "solar") {
      // Between planets the camera keeps its direction (the user may orbit) and its distance follows the ship, see followBack.
      // In the exit the camera looks at the planet and comes in to the distance of the close-up, so the close-up that follows is no change.
      let e = 0;
      let length = followBack();
      centerTmp.copy(ship.position);
      if (trip.phase === "exit") {
        const mesh = solar.bodies.find((b) => b.name === trip.to.name).mesh;
        const x = Math.min(1, (now - trip.phaseStart) / TRIP_EXIT);
        e = x * x * (3 - 2 * x);
        centerTmp.lerp(mesh.getWorldPosition(liveTmp), e);
        length += (mesh.geometry.parameters.radius * mesh.scale.x * (mesh.userData.closeupRadii ?? CLOSEUP_RADII) - length) * e;
      }
      offsetTmp.copy(camera.position).sub(centerTmp).setLength(length);
      camera.position.copy(centerTmp).add(offsetTmp);
      controls.target.copy(centerTmp);
    }
  }
}

// Soft start and stop ("fade in and out" of the speed): the first and last tenth of the time the ship speeds up and
// slows down evenly, in between it flies at a constant speed. The area under the speed curve stays 1, so the
// total travel time is the one shown; the constant speed is 1 / 0.9 = 1.11 times the chosen one.
const RAMP = 0.1;
// A trip to another star brakes earlier: it ends at the edge of the target system (point 3), where the film stops, so the last quarter of
// the time is the braking. The area under the speed curve stays 1 (the top speed is 1 / (1 - (up + down) / 2) times the chosen one).
const RAMP_STAR_DOWN = 0.25;
const rampDown = () => (trip.mode === "star" ? RAMP_STAR_DOWN : RAMP);
function rampDistance(t) {
  const up = RAMP;
  const down = rampDown();
  const top = 1 / (1 - (up + down) / 2);
  if (t < up) return (top * t * t) / (2 * up);
  if (t > 1 - down) return 1 - (top * (1 - t) ** 2) / (2 * down);
  return top * (up / 2 + (t - up));
}
const rampSpeed = (t) => Math.min(1, t / RAMP, (1 - t) / rampDown()); // 0 to 1, the share of the top speed

// A place in view: a planet gets its close-up (as if clicked), a star or the Sun is shown as its system. Used for
// the start and for the arrival of the trip.
function showArrival() {
  trip.follow = false;
  // A trip to another star ends at the edge of its system (point 3), not at the planet: the system is shown (in the real scale it already is).
  const now = performance.now() / 1000;
  if (trip.mode === "star") {
    if (realScale) {
      showSoft(now, SOFT_WAIT); // the real scale is already in the target system, only the lines have to come back
      return;
    }
    showPlace(trip.to, false, true);
    // The camera keeps the side it came in from instead of swinging to the standard view: the arrival is then the
    // end of the approach and not a cut. Only lifted a little, so the orbits are not seen edge on.
    if (current?.system === activeExo && activeExo) {
      const dir = arriveTmp.copy(camera.position).sub(activeExo.group.position);
      if (dir.lengthSq() > 0) {
        dir.normalize();
        if (dir.y < 0.35) dir.setY(0.35).normalize();
        startFlight(() => activeExo.group.position.clone(), activeExo.viewDistance, dir.clone());
      }
    }
    // A planet was named as the target, not only its star: the system is held for a moment and then the camera
    // goes on to the planet itself. The lines and the zone come back there, see stepSoft.
    if (trip.to.kind === "exo" && current?.follow) planetAt = now + FLIGHT_MS / 1000 + PLANET_WAIT;
    else showSoft(now, SOFT_WAIT);
    return;
  }
  showPlace(trip.to, true);
  showSoft(now, SOFT_WAIT);
}
const arriveTmp = new THREE.Vector3();

function showPlace(to, keepView = false, systemOnly = false) {
  if (to.kind === "planet") {
    const body = solar.bodies.find((b) => b.name === to.name);
    if (body) selectBody(solar, body, keepView);
  } else if (to.kind === "exo") {
    showSystem(to.star, to.planet);
    if (!systemOnly) enterCloseup(); // on to the planet itself
  } else if (to.star === SUN_POINT) {
    showSystem(EARTH.star, EARTH.planet);
  } else if (to.star.planets.length) {
    showSystem(to.star, to.star.planets[0]);
  } else {
    showLoneStar(to.star);
  }
}
// A star without planets (Alpha Centauri A or B): the camera flies to it; there is no planet to choose, so no ring and no story.
function showLoneStar(star) {
  leaveCloseup();
  current = null;
  ring.visible = false;
  hasStory = false; // the info says that no planet is chosen, instead of the story of the last one
  applyStoryVisibility();
  updateCloseupButton();
  if (realScale) return setHome(star);
  if (activeExo?.star !== star) {
    if (activeExo) disposeSystem(activeExo);
    activeExo = exoSystem(star);
  }
  const target = toMapPosition(star, new THREE.Vector3());
  activeExo.group.position.copy(target);
  // the black hole is seen from the side the trip came from (its disc is tilted towards the Earth), a little from above: at a slant, not
  // straight down on the disc
  const side = star.blackHole ? target.clone().negate().normalize().add(new THREE.Vector3(0, 0.25, 0)).normalize() : null;
  startFlight(() => target, activeExo.viewDistance, side ?? viewDirectionOf(activeExo));
  if (star.blackHole) hideCaption(), extras?.show("sgrA"); // the black hole: a picture, not to scale; no text over it
}

// The camera cuts away everything closer than its near plane (0.01). A trip ends 1.5 radii from a planet that is 0.0135 wide
// on the map, so the planet would be cut and the ship seemed to be inside it. During a trip the near plane is smaller.
function setNear(value) {
  if (realScale) return; // the real scale sets the near plane itself, see updateCameraRange
  camera.near = value;
  camera.updateProjectionMatrix();
}

const TRIP_INTRO = 2.5; // seconds of the film, real time
const TRIP_TURN = 2.5;
const TRIP_JUMP = 1.2;
const TRIP_EXIT = 1.8;
const TRIP_DEPART = 3; // the ship flies out of the start system (only trips to and between stars)
function setPhase(name, now) {
  trip.phase = name;
  trip.phaseStart = now;
  trip.warpTarget = name === "jump" || name === "cruise" ? 1 : 0; // hyperspace: the stars are streaks all the time
  // the sounds of the jump (atmosphere.js): a rising tone from the turn to the jump, the thump of the jump, the hiss of the arrival
  if (name === "turn" && !trip.log) ambient.jumpSound("spool", TRIP_TURN + (trip.mode === "star" ? TRIP_DEPART : 0));
  if (name === "jump") ambient.jumpSound("jump");
  if (name === "exit" && !trip.log) ambient.jumpSound("exit");
  if (name === "turn") {
    hideSoft(); // the orbit lines and the zone are in the way of the flight
    leaveCloseup(); // the close-up would pull the camera back to the start planet
    updateCloseupButton();
    setQuiet(true);
    flight = null;
    turnFrom.pos.copy(camera.position);
    turnFrom.target.copy(controls.target);
  }
  if (name === "exit" && trip.real) {
    // The cut: out of hyperspace the ship is at the edge of the target system, on the side of the start star, and the target system is the home now.
    trip.frame = "target";
    setHome(trip.toStar);
    shipLine.visible = false;
    ringPosition(shipTarget.position);
  }
  if (name === "cruise") {
    trip.jd0 = JD_AT_LOAD + solar.time * 365.25;
    trip.cruiseStart = now;
    if (trip.tookClock) {
      timeScale = trip.watchScale;
      speedSlider.value = String((Math.log10(timeScale) / 8) * 100);
      updateSpeedText();
    }
  }
}

let tripShownAt = 0;
const shipTmp = new THREE.Vector3();
function stepTrip(now) {
  if (!trip) return;
  if (trip.phase === "route") {
    // Only the line is drawn and somebody flies it by hand. The film does not run, but the target system is built
    // just as it would be on a flight: without it the camera arrives at a bare point of light, because an
    // exoplanet system only exists while it is being shown.
    if (trip.showTarget && !trip.targetBuilt) buildTripTarget();
    return;
  }
  const elapsed = now - trip.phaseStart;
  if (trip.phase === "intro" && elapsed >= TRIP_INTRO) setPhase("turn", now);
  else if (trip.phase === "turn" && elapsed >= TRIP_TURN) setPhase(trip.mode === "star" ? "depart" : trip.log ? "cruise" : "jump", now);
  else if (trip.phase === "depart" && elapsed >= TRIP_DEPART) setPhase("jump", now);
  else if (trip.phase === "jump" && elapsed >= TRIP_JUMP) setPhase("cruise", now);
  else if (trip.phase === "exit" && elapsed >= TRIP_EXIT) {
    setPhase("done", now);
    explorer?.emit("trip");
    track(`trip-arrived-${trip.mode}`);
    if (trip.mode === "star") explorer?.emit("starTrip");
    setNear(0.01);
    planStop.title = stopLabel(); // the x says what it does when the pointer rests on it
    leaveEgo();
    setQuiet(false);
    showTripResult();
    showCaption(TRAVEL_UI[lang].arrived, CAPTION_STAY);
    showArrival(); // out of hyperspace at the target system: now on to the planet if one was chosen
    // a flight of a discovery goes on with its story (discoveries.js)
    if (afterTrip) {
      const story = afterTrip;
      afterTrip = null;
      setTimeout(story, 1800);
    }
  }
  const jd = JD_AT_LOAD + solar.time * 365.25;
  // How much of the way is behind us. On the clock of the world between planets, on the clock of the film
  // between stars. The travel time in the box below is worked out from this share either way, so it stays the
  // real time for the speed that was chosen.
  const share =
    trip.phase !== "cruise"
      ? trip.phase === "exit" || trip.phase === "done"
        ? 1
        : 0
      : trip.tookClock
        ? (jd - trip.jd0) / trip.days
        : (now - trip.cruiseStart) / trip.film;
  const t = Math.min(1, Math.max(0, share));
  trip.speedFactor = rampSpeed(t);
  trip.share = rampDistance(t); // the share of the hyperspace part, the ship starts and stops softly
  // The target system is put into the sky as soon as the start is behind us, so the approach shows it growing.
  if (trip.showTarget && !trip.targetBuilt && trip.phase === "cruise") buildTripTarget();
  // The streaks die away while the ship brakes (the last quarter of a trip to a star) instead of being switched
  // off at the arrival. A hard cut from full blur to a still picture was what made the arrival feel like a jump.
  if (trip.phase === "cruise" && !trip.log) trip.warpTarget = Math.min(1, (1 - t) / rampDown());
  if (trip.log) {
    trip.logR = logDistance(t, trip.log);
    trip.share = (trip.logR - trip.log.ca) / (trip.log.D - trip.log.cb - trip.log.ca);
    // The streaks only where the ship is fast: far from both planets.
    if (trip.phase === "cruise") trip.warpTarget = Math.min(1, Math.min(trip.logR, trip.log.D - trip.logR) / (0.1 * trip.log.D));
  }
  const u = trip.uStart + (trip.uEnd - trip.uStart) * trip.share; // the share of the whole line
  if (trip.phase === "intro" || trip.phase === "turn") homePosition(ship.position);
  else if (trip.phase === "depart") {
    // out of the start system, to its edge (point 2)
    const e = Math.min(1, (now - trip.phaseStart) / TRIP_DEPART);
    ship.position.lerpVectors(homePosition(homeTmp), trip.p2, e * e * (3 - 2 * e));
  } else if (trip.phase === "jump") ship.position.copy(trip.p2);
  else if (trip.real) ship.position.copy(trip.frame === "target" ? trip.p3 : trip.p2); // the cruise is a cut: the ship waits at the edge
  else tripMap(lerp3(trip.o, trip.d, u), ship.position);
  if (trip.mode === "solar" && trip.phase === "exit") {
    ship.position.add(liveShift(shiftTmp)); // stays the same distance from the planet while it moves
    ringPosition(shipTarget.position);
  }
  // The glow keeps a fixed size on the screen, whatever the zoom: the ship is tiny against the map.
  const size = camera.position.distanceTo(ship.position) * 0.02;
  shipGlow.children.forEach((layer, i) => (layer.material.uniforms.uSize.value = size * (i === 0 ? 1 : 2.4)));
  ship.visible = trip.phase !== "intro" && !egoOn;
  if (t >= 1 && trip.phase === "cruise") {
    trip.arrived = true; // the flight itself is over, the film goes on with the exit
    if (trip.tookClock) restoreTimeSpeed();
    setPhase("exit", now);
  }
  if (trip.phase === "done" || now - tripShownAt < 0.3) return;
  tripShownAt = now;
  const seconds = t * trip.days * 86400;
  const board = trip.beta < 1 ? duration(boardSeconds(seconds, trip.beta), lang) : "-";
  showCaption(
    trip.phase === "cruise"
      ? TRAVEL_UI[lang].live({ percent: fmt(trip.share * 100, 0), time: duration(seconds, lang), board })
      : TRAVEL_UI[lang].phase[trip.phase]
  );
}

// The streaks of the stars grow with the speed: the ship of the planner, or the free flight with a step in c.
let warp = 0;
function stepWarp(dt) {
  let target = 0;
  // The hyperspace streaks are only seen from inside the ship (first person); from outside there is no motion blur.
  if (trip && planView.value === "ego") target = Math.max(target, trip.warpTarget ?? 0);
  target = Math.max(target, pathWarp); // the jump of the discovery trail
  warp += (target - warp) * Math.min(1, dt * 3);
  ambient.hyperspace(Math.max(trip?.warpTarget ?? 0, pathWarp)); // the sound of hyperspace, in both views (atmosphere.js)
  warpPass.enabled = warp > 0.01;
  warpPass.uniforms.uStrength.value = warp;
  stepWarpField(dt);
  if (warpPass.enabled) {
    // The streaks run out of the point we fly towards. The panels shift the picture (layoutView), so that point is not the middle of
    // the screen: it is where a point far ahead along the view direction lands on the screen.
    camera.updateMatrixWorld();
    camera.getWorldDirection(warpAhead).multiplyScalar(1000).add(camera.position).project(camera);
    warpPass.uniforms.uCenter.value.set(warpAhead.x * 0.5 + 0.5, warpAhead.y * 0.5 + 0.5);
  }
}
const warpAhead = new THREE.Vector3();

// During the jump and in hyperspace the camera rolls a little round the direction of view (up to about 3 degrees, swaying slowly), and back
// to level at the arrival. After controls.update, which sets the view afresh every frame, so the roll does not add up. Not for a visitor who
// asked for less motion.
let jumpRoll = 0;
function stepJumpRoll(now, dt) {
  const inJump = trip && (trip.phase === "jump" || trip.phase === "cruise") && !REDUCED_MOTION;
  const target = inJump ? (trip.warpTarget ?? 0) * (0.035 + 0.02 * Math.sin(now * 0.45)) : 0;
  jumpRoll += (target - jumpRoll) * Math.min(1, dt * 1.5);
  if (Math.abs(jumpRoll) > 1e-4) camera.rotateZ(jumpRoll);
}

// ---------------------------------------------------------------- the Crab Nebula (the discovery "crab-nebula", "view:crab")
// Its place in the sky from SIMBAD (ICRS, J2000: RA 05h 34m 31.8s, Dec +22 deg 01 min 03 s), its distance 6,500 light years and its size six
// light years (NASA, Messier 1). The camera on the Earth turns towards it, and a film plays at its place: the guest star of 1054 flares up and
// fades, its blast wave grows into the nebula, red and orange threads round a blue glow, and at its centre the pulsar sweeps two beams of
// light. An artist's picture, much enlarged and slowed down (the real pulsar turns 30 times a second); the caption says so.
const CRAB = { ra: (5 + 34 / 60 + 31.8 / 3600) * 15, dec: 22 + 1 / 60 + 3 / 3600, ly: 6500 };
const CRAB_FRAGMENT = `
  uniform float uTime;
  uniform float uGrow;   // 0 to 1: the blast wave grows into the nebula
  uniform vec3 uEye;     // the camera, in the space of the nebula
  uniform float uInside; // 0 seen from outside, 1 from the middle
  uniform float uFront;  // how bright the front of the blast wave is
  varying vec3 vLocal;
  ${NOISE_GLSL}
  float fbm3(vec3 p) {
    return 0.5 * noise(p) + 0.25 * noise(p * 2.07) + 0.125 * noise(p * 4.13) + 0.0625 * noise(p * 8.3);
  }
  void main() {
    vec3 ro = uEye;
    vec3 rd = normalize(vLocal - uEye);
    // the ray through a sphere of radius 1
    float b = dot(ro, rd);
    float c = dot(ro, ro) - 1.0;
    float h = b * b - c;
    if (h < 0.0) discard;
    h = sqrt(h);
    float t0 = max(-b - h, 0.0);
    float t1 = -b + h;
    const int STEPS = ${IS_MOBILE ? 20 : 30};
    float dt = (t1 - t0) / float(STEPS);
    float t = t0 + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    float R = 0.07 + 0.74 * uGrow;               // the edge of the blast wave
    vec3 col = vec3(0.0);
    float alpha = 0.0;
    for (int i = 0; i < STEPS; i++) {
      vec3 p = ro + rd * t;
      // a little egg shaped, as the real one, with a ragged outline
      // a frayed outline: broad bulges and many thin tongues of gas reaching out
      vec3 way = normalize(p + 1e-4);
      float tongue = pow(noise(way * 9.0 + 2.0), 3.0) * 0.45 + pow(noise(way * 19.0 + 7.0), 4.0) * 0.3;
      float r = length(p * vec3(1.0, 0.82, 0.9)) / (0.74 + 0.36 * noise(way * 2.5 + 4.0) + tongue);
      if (r < R + 0.06) {
        vec3 q = p / max(R, 0.2) * 2.4 + vec3(0.0, 0.0, uTime * 0.02);
        q += (vec3(noise(q * 1.7), noise(q * 1.7 + 11.0), noise(q * 1.7 + 23.0)) - 0.5) * 0.55; // the threads twisted and torn
        // thin glowing threads: ridges of noise (where the noise crosses its middle), at two scales
        float r1 = pow(1.0 - abs(2.0 * noise(q * 2.2 + 9.0) - 1.0), 10.0);
        float r2 = pow(1.0 - abs(2.0 * noise(q * 5.0 + 3.0) - 1.0), 14.0);
        float n = fbm3(q);
        float inside = 1.0 - smoothstep(R * 0.72, R + 0.05, r);  // a frayed edge
        float outer = smoothstep(R * 0.3, R * 0.9, r);           // the threads lie mostly in the outer part
        float fil = (r1 + 0.6 * r2) * inside * (0.15 + outer) * smoothstep(0.38, 0.68, n);
        float core = exp(-pow(r / (R * 0.45), 2.0)) * inside;   // the blue glow of the electrons round the pulsar
        vec3 c1 = mix(vec3(1.0, 0.14, 0.05), vec3(1.0, 0.66, 0.16), smoothstep(0.35, 0.72, n)); // the threads: red, orange and gold
        c1 = mix(c1, vec3(0.35, 1.0, 0.55), smoothstep(0.55, 0.8, noise(q * 1.3 + 31.0)) * 0.7);  // greenish patches, as in the Hubble picture
        vec3 c2 = mix(vec3(0.22, 0.42, 1.0), vec3(0.6, 0.9, 1.0), r2);
        // wisps that run outwards through the blue glow
        float wisp = pow(0.5 + 0.5 * sin(r * 34.0 - uTime * 3.0 + n * 6.0), 5.0) * core;
        float knot = pow(1.0 - abs(2.0 * noise(q * 11.0) - 1.0), 18.0) * inside * outer;
        col += (c1 * (fil * 4.6 + knot * 2.5) + c2 * (core * 0.34 + wisp * 0.8) * (1.0 - 0.75 * uInside)) * dt * (1.0 - 0.45 * uInside) * (1.0 - smoothstep(0.78, 0.99, length(p)));
        // dark lanes of dust in front of the glow give depth
        float dust = smoothstep(0.62, 0.8, noise(q * 3.1 + 57.0)) * inside * outer;
        col *= 1.0 - dust * dt * 1.6;
        alpha += (fil * 0.45 + dust * 0.9) * dt;
        // the shock front of the blast wave: a bright thin shell while it grows
        col += vec3(1.0, 0.85, 0.7) * exp(-pow((r - R) / 0.025, 2.0)) * (1.0 - uGrow) * dt * 10.0 * uFront;
      }
      t += dt;
    }
    alpha = min(alpha, 0.7);
    col = max(col - 0.025, 0.0) * (1.0 - 0.35 * uInside);
    gl_FragColor = vec4(1.0 - exp(-col * 1.25), alpha); // a soft limit: bright parts stay coloured; the light is added to the sky behind
  }`;
function crabModel(point, eye) {
  const group = new THREE.Group();
  const nebula = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uGrow: { value: 0 }, uInside: { value: 0 }, uFront: { value: 1 }, uEye: { value: new THREE.Vector3() } },
      vertexShader: `varying vec3 vLocal; void main() { vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: CRAB_FRAGMENT,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    })
  );
  // the guest star: a bright point with a large glow that flares up and fades
  const flash = starGlow(0xf4f6ff, 1);
  // the pulsar and its two beams of light (cones, from the centre outwards)
  const pulsar = starGlow(0xcfe0ff, 0.06);
  const beamGeometry = new THREE.ConeGeometry(0.035, 1.1, 24, 1, true);
  beamGeometry.translate(0, -0.55, 0);
  const beamMaterial = new THREE.ShaderMaterial({
    uniforms: { uOn: { value: 0 } },
    vertexShader: `varying float vY; void main() { vY = -position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uOn; varying float vY; void main() { gl_FragColor = vec4(vec3(0.6, 0.75, 1.0) * uOn * pow(1.0 - vY / 1.1, 2.0) * 0.45, 1.0); }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const beams = new THREE.Group();
  const up = new THREE.Mesh(beamGeometry, beamMaterial);
  up.rotation.x = Math.PI; // the tip at the centre
  const down = new THREE.Mesh(beamGeometry, beamMaterial);
  beams.add(up, down);
  beams.rotation.z = 0.5; // the axis of the beams is tilted against the axis of the spin
  const spin = new THREE.Group();
  spin.add(beams);
  const heart = crabHeart();
  group.add(nebula, flash, pulsar, spin, heart);
  group.position.copy(point);
  const size = point.distanceTo(eye) * Math.tan(13 * DEG); // about a quarter of the view wide
  group.scale.setScalar(size);
  group.lookAt(eye);
  // the glows are sized in world units (GLOW_VERTEX ignores the scale of the group): the flare reaches beyond the nebula, the pulsar is a spark
  for (const [glow, k] of [[flash, 2.6], [pulsar, 0.18]]) for (const layer of glow.children) layer.material.uniforms.uSize.value *= size * k;
  group.userData = { nebula, flash, pulsar, spin, beamMaterial, heart, size };
  return group;
}
// The middle of the nebula, seen after flying in (an artist's picture): the neutron star, rings of the wind it drives that run outwards, two
// jets along the axis of its spin, and sparks spiralling away. Sizes and speeds are far from the real ones.
function crabHeart() {
  const heart = new THREE.Group(); // in the units of the nebula (radius 1)
  const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const uniforms = { uTime: { value: 0 }, uOn: { value: 0 } };
  const vertex = "varying vec3 vP; varying vec2 vUv; void main() { vP = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  const star = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 48, 32),
    new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, transparent: true, fragmentShader: `uniform float uTime; uniform float uOn; varying vec3 vP; ${NOISE_GLSL}
      void main() { float n = noise(vP * 420.0 + uTime * 0.8); gl_FragColor = vec4(mix(vec3(0.45, 0.65, 1.0), vec3(1.0), n), uOn); }` })
  );
  const wind = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.8),
    new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, side: THREE.DoubleSide, ...additive, fragmentShader: `uniform float uTime; uniform float uOn; varying vec2 vUv; ${NOISE_GLSL}
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);
        float n = noise(vec3(cos(a) * 4.0, sin(a) * 4.0, r * 9.0 - uTime * 1.5));
        float rings = pow(0.5 + 0.5 * sin(r * 46.0 - uTime * 6.0 + n * 3.5), 6.0);
        float inner = exp(-pow((r - 0.2) / 0.025, 2.0)) * (0.6 + n);
        float glow = (rings * (0.25 + n) * (1.0 - r) + inner + exp(-r * 9.0)) * smoothstep(0.03, 0.12, r);
        gl_FragColor = vec4(mix(vec3(0.15, 0.4, 1.0), vec3(0.75, 0.95, 1.0), clamp(glow - 0.3, 0.0, 1.0)) * glow * uOn, 1.0);
      }` })
  );
  wind.rotation.x = -Math.PI / 2 + 0.2;
  const jets = [1, -1].map((side) => {
    const geometry = new THREE.CylinderGeometry(0.05, 0.004, 0.55, 32, 24, true);
    geometry.translate(0, 0.275, 0);
    const jet = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, side: THREE.DoubleSide, ...additive, fragmentShader: `uniform float uTime; uniform float uOn; varying vec3 vP; varying vec2 vUv; ${NOISE_GLSL}
      void main() {
        float n = noise(vec3(vUv.x * 14.0, vUv.y * 9.0 - uTime * 3.5, 0.0));
        float a = (0.04 + n * n * 0.9) * pow(max(1.0 - vUv.y, 0.0001), 2.2);
        gl_FragColor = vec4(vec3(0.55, 0.75, 1.0) * a * uOn, 1.0);
      }` }));
    jet.rotation.x = side > 0 ? 0.2 : Math.PI + 0.2;
    return jet;
  });
  const random = mulberry(1054);
  const sparks = Array.from({ length: IS_MOBILE ? 350 : 900 }, () => ({ a: random() * Math.PI * 2, phase: random(), speed: 0.12 + random() * 0.2, lift: (random() - 0.5) * 0.35 }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(sparks.length * 3), 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xbfe0ff, size: 2, sizeAttenuation: false, opacity: 0, ...additive }));
  points.frustumCulled = false;
  heart.add(wind, ...jets, points, star);
  heart.userData = { uniforms, sparks, points };
  heart.visible = false;
  return heart;
}
function stepCrabHeart(heart, on, t) {
  heart.visible = on > 0.01;
  if (!heart.visible) return;
  const { uniforms, sparks, points } = heart.userData;
  uniforms.uTime.value = t;
  uniforms.uOn.value = on;
  const array = points.geometry.attributes.position.array;
  for (const [i, s] of sparks.entries()) {
    const k = (s.phase + t * s.speed) % 1;
    const r = 0.02 + 0.45 * k;
    const a = s.a + 2.4 * k;
    array.set([Math.cos(a) * r, s.lift * k * k + Math.sin(a) * r * 0.2, Math.sin(a) * r], i * 3);
  }
  points.geometry.attributes.position.needsUpdate = true;
  points.material.opacity = on * 0.8;
}
let crab = null; // { start, marks, point, model } while it is shown
// inside: the camera flies into the middle of the nebula; outside: it looks at the whole nebula again
function crabCamera(point, eye, inside, size) {
  return inside ? point.clone().addScaledVector(eye.clone().sub(point).normalize(), size * 0.5).add(new THREE.Vector3(0, size * 0.1, 0)) : eye;
}
function showCrab(inside = false) {
  if (crab) {
    // already shown (the next stage of the same story): the film goes on, the camera flies in or out
    if (crab.inside !== inside) {
      crab.inside = inside;
      if (inside) crab.start = Math.min(crab.start, performance.now() / 1000 - 14); // the nebula and its pulsar are there
      flyToView({ position: crabCamera(crab.point, crab.eye, inside, crab.model.userData.size), target: crab.point }, 4500);
    }
    return;
  }
  hideCrab(true);
  const dir = skyDirection(CRAB);
  const ra = CRAB.ra * DEG;
  const dec = CRAB.dec * DEG;
  const point = toMapPosition({ x: CRAB.ly * Math.cos(dec) * Math.cos(ra), y: CRAB.ly * Math.cos(dec) * Math.sin(ra), z: CRAB.ly * Math.sin(dec) }, new THREE.Vector3());
  const eye = skyEye(point);
  const model = crabModel(point, eye);
  startFadeIn(model);
  const label = labelSprite(`${TRAVEL_UI[lang].crabName} · ${fmt(CRAB.ly, 0)} ${UI[lang].lightYears}`);
  label.position.copy(point);
  label.center.set(0.5, -6);
  scene.add(model, label);
  crab = { start: performance.now() / 1000 + (inside ? -14 : 2.6), marks: [model, label], point, eye, inside, model };
  flyToView({ position: crabCamera(point, eye, inside, model.userData.size), target: point }, inside ? 4500 : undefined);
  showPictureNote(TRAVEL_UI[lang].crabNote);
  track("crab-view");
  extras?.show("crab", model);
}
function hideCrab(quiet = false) {
  if (!crab) return;
  extras?.hide("crab");
  for (const o of crab.marks) o.removeFromParent();
  crab = null;
  setSharpness();
  if (!quiet) hideCaption();
}
// the film: 0 to 2 s the guest star flares up, 2 to 12 s the blast wave grows into the nebula while the star fades, then the pulsar sweeps
function stepCrab(now) {
  if (!crab) return;
  // the volume of gas is costly to draw, most of all from inside it: with full sharpness some graphics cards left black blocks
  setSharpness(crab.inside || flight ? 0.7 : 1);
  const { nebula, flash, pulsar, spin, beamMaterial } = crab.model.userData;
  const t = REDUCED_MOTION ? 30 : Math.max(0, now - crab.start);
  const flare = Math.min(1, t / 1.2) * (1 - THREE.MathUtils.smoothstep(t, 2.5, 9));
  for (const [i, layer] of flash.children.entries()) layer.material.uniforms.uOpacity.value = flare * (i === 0 ? 1 : 0.5);
  flash.visible = flare > 0.01;
  const grow = THREE.MathUtils.smoothstep(t, 1.6, 12);
  nebula.material.uniforms.uGrow.value = grow;
  nebula.material.uniforms.uTime.value = now % 1000;
  crab.model.updateMatrixWorld();
  crab.model.worldToLocal(nebula.material.uniforms.uEye.value.copy(camera.position));
  const on = THREE.MathUtils.smoothstep(t, 10, 13);
  // how deep the camera is in the nebula: there the heart shows, and the small marks of the far view fade
  const { heart, size } = crab.model.userData;
  const deep = 1 - THREE.MathUtils.smoothstep(camera.position.distanceTo(crab.point), size * 0.75, size * 2.2);
  nebula.material.uniforms.uInside.value = deep;
  stepCrabHeart(heart, deep * on, REDUCED_MOTION ? 3 : now % 1000);
  pulsar.visible = on * (1 - deep) > 0.01;
  beamMaterial.uniforms.uOn.value = on * (1 - 0.8 * deep);
  spin.rotation.y = now * 1.6; // slowed down: the real one turns 30 times a second
}

// ---------------------------------------------------------------- the 3D pictures of the discoveries ("view:<name>", EXHIBITS)
// One frame for the artist's pictures of the discoveries (besides Sagittarius A* and the Crab Nebula, which have their own): each stands at its
// real place on the map, the camera flies there, a caption says what is an artist's picture and gives the real numbers with their sources.
// An exhibit: place() gives { point, eye } (where it stands, where the camera goes), build(point, eye) the model, step(model, t, now) moves it
// (t: seconds since the arrival; with REDUCED_MOTION a fixed moment), label() the name mark, note the key of its caption in TRAVEL_UI.
const EXHIBITS = {};
let exhibit = null; // { name, start, marks, model } while one is shown
// Where the camera stands to look at a far object of the sky (a nebula, the middle of the Milky Way, Andromeda): out on the map, a little in
// front of it, on the line from the Sun, so one flies there (the discovery trail) and sees it from close by; the picture is made to the
// same size on the screen whatever the distance. In the real scale the sky is a sphere round the home star: there the camera stays at home.
const SKY_EYE = 4; // map units in front of the object
function skyEye(point) {
  const dir = point.clone().normalize();
  return realScale ? dir.multiplyScalar(0.35) : point.clone().addScaledVector(dir, -Math.min(SKY_EYE, point.length() * 0.5));
}
const skyPoint = ({ ra, dec, ly }) =>
  toMapPosition({ x: ly * Math.cos(dec * DEG) * Math.cos(ra * DEG), y: ly * Math.cos(dec * DEG) * Math.sin(ra * DEG), z: ly * Math.sin(dec * DEG) }, new THREE.Vector3());
// near a star of the map: the camera stands a little on the side of the Sun (we come from there), looking at it
const nearStar = (place, away = 0.6) => {
  const point = skyPoint(place);
  return { point, eye: point.clone().addScaledVector(point.clone().normalize(), -away) };
};
function showExhibit(name) {
  if (exhibit?.name === name) return; // the next stage of the same story: the picture goes on
  hideExhibit(true);
  const ex = EXHIBITS[name];
  const { point, eye } = ex.place();
  const model = ex.build(point, eye);
  startFadeIn(model, ...(model.userData.extraMarks ?? []));
  const label = labelSprite(ex.label());
  label.position.copy(point);
  label.center.set(0.5, model.userData.labelCenter ?? -7); // above the picture; a number over 1 puts the name below it
  const extra = model.userData.extraMarks ?? []; // marks of its own beside the model (labels that keep their size on the screen)
  scene.add(model, label, ...extra);
  // a small legend in a corner (colour and name), if the picture has one: it explains without covering the picture
  if (model.userData.button) {
    const button = document.createElement("button");
    button.id = "exhibit-button";
    button.type = "button";
    button.textContent = model.userData.button.text;
    button.addEventListener("click", model.userData.button.press);
    document.body.append(button);
  }
  if (model.userData.legend) {
    const legend = document.createElement("div");
    legend.id = "exhibit-legend";
    for (const [color, text] of model.userData.legend) {
      const row = document.createElement("span");
      const dot = document.createElement("i");
      dot.style.background = color;
      row.append(dot, text);
      legend.append(row);
    }
    document.body.append(legend);
  }
  exhibit = { name, start: performance.now() / 1000 + 2.6, marks: [model, label, ...extra], model };
  // the controls keep the camera at least controls.minDistance from the point it looks at. A picture seen from closer (Europa, Olympus
  // Mons) lowers that minimum while it is shown, so the point stays the object itself and dragging turns the view round it
  const close = point.distanceTo(eye);
  if (close < controls.minDistance * 1.5) {
    exhibit.minDistance = controls.minDistance;
    controls.minDistance = close * 0.3;
  }
  flyToView({ position: eye, target: point });
  showPictureNote(TRAVEL_UI[lang][ex.note]);
  track(`${name}-view`);
  extras?.show(name, model);
}
// one button of a picture: it starts something that goes on until the button is pressed again (userData.on, since userData.off)
function toggleButton(group, play, stop, change) {
  return {
    text: play,
    press: (event) => {
      const data = group.userData;
      const running = data.on !== null && data.off === null;
      if (running) data.off = performance.now();
      else {
        data.on = performance.now();
        data.off = null;
      }
      event.currentTarget.textContent = running ? play : stop;
      change?.(!running);
    },
  };
}
// a picture that is costly to draw may ask for fewer pixels (EXHIBITS.name.pixelRatio); without it the usual sharpness
function setSharpness(most = 2) {
  const ratio = Math.min(window.devicePixelRatio, 2, most);
  if (renderer.getPixelRatio() === ratio) return;
  renderer.setPixelRatio(ratio);
  resize();
}
function hideExhibit(quiet = false) {
  if (!exhibit) return;
  extras?.hide(exhibit.name);
  setSharpness();
  if (exhibit.model.userData.near) setNear(0.01); // back to the usual near plane
  if (exhibit.minDistance) controls.minDistance = exhibit.minDistance; // and the usual nearest distance of the controls
  for (const o of exhibit.marks) o.removeFromParent();
  document.getElementById("exhibit-legend")?.remove();
  document.getElementById("exhibit-button")?.remove();
  document.getElementById("exhibit-card")?.remove();
  document.getElementById("io-veil")?.remove();
  document.getElementById("titan-peek")?.remove();
  exhibit = null;
  if (!quiet) hideCaption();
}
// A picture of a discovery fades in instead of popping up: every material of it gets one line at the end of its fragment shader that scales
// its colour (and alpha) by a shared value, which goes from 0 to 1 in FADE_MS after the picture is built. Against black space, fading the
// colour of a solid body looks like fading it in.
const FADE_MS = 1600;
const pictureFade = { value: 1, start: 0 };
function patchFade(material) {
  if (material.userData.fadePatched) return;
  material.userData.fadePatched = true;
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, r) => {
    before?.call(material, shader, r);
    shader.uniforms.uFadeIn = pictureFade;
    const at = shader.fragmentShader.lastIndexOf("}");
    shader.fragmentShader = `uniform float uFadeIn;
${shader.fragmentShader.slice(0, at)}  gl_FragColor *= uFadeIn;
}`;
  };
  material.needsUpdate = true;
}
function startFadeIn(...objects) {
  if (REDUCED_MOTION) return;
  for (const o of objects) o.traverse((x) => (Array.isArray(x.material) ? x.material : x.material ? [x.material] : []).forEach(patchFade));
  pictureFade.value = 0;
  pictureFade.start = performance.now();
}
function stepFadeIn() {
  if (pictureFade.value >= 1) return;
  const u = Math.min(1, (performance.now() - pictureFade.start) / FADE_MS);
  pictureFade.value = u * u * (3 - 2 * u);
}
function stepExhibit(now) {
  if (!exhibit) return;
  const t = REDUCED_MOTION ? 40 : Math.max(0, now - exhibit.start);
  setSharpness(EXHIBITS[exhibit.name].pixelRatio);
  // a picture may come closer than any body of the map (the ground of Olympus Mons): it says how near the camera must cut (userData.near)
  const near = exhibit.model.userData.near;
  if (near && camera.near !== near) setNear(near);
  EXHIBITS[exhibit.name].step(exhibit.model, t, REDUCED_MOTION ? 40 : now % 10000);
}
// a sphere of volume fog seen from inside or outside: the ray through it from the camera (uEye, in the space of the mesh), cut at a hard
// core of radius uCore (a star), with the steps for phones halved
const VOLUME_RAY_GLSL = `
  uniform vec3 uEye;
  uniform float uCore;
  varying vec3 vLocal;
  const float R = 1.0;
  bool volumeRay(out vec3 ro, out vec3 rd, out float t0, out float t1) {
    ro = uEye;
    rd = normalize(vLocal - uEye);
    float b = dot(ro, rd);
    float h = b * b - (dot(ro, ro) - R * R);
    if (h < 0.0) return false;
    h = sqrt(h);
    t0 = max(-b - h, 0.0);
    t1 = -b + h;
    float hc = b * b - (dot(ro, ro) - uCore * uCore);
    if (hc > 0.0) {
      float ts = -b - sqrt(hc);
      if (ts > t0) t1 = min(t1, ts);
    }
    return t1 > t0;
  }`;
const VOLUME_STEPS = IS_MOBILE ? 12 : 24;
const LOCAL_VERTEX = `varying vec3 vLocal; void main() { vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// a volume of fog on a sphere of radius 1 (BackSide, so it is drawn from inside too); its light is added to what is behind
function volumeMesh(fragment, uniforms = {}) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uEye: { value: new THREE.Vector3() }, uCore: { value: 0 }, ...uniforms },
      vertexShader: LOCAL_VERTEX,
      fragmentShader: fragment,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
}
const setEye = (mesh) => {
  mesh.updateWorldMatrix(true, false);
  mesh.worldToLocal(mesh.material.uniforms.uEye.value.copy(camera.position));
};
// A boiling star: cells of hot gas that rise and sink, darker at the edge of the disc (limb darkening), with dark spots. uHot, uMid, uCool:
// its colours from the brightest cells to the dark lanes.
const STAR_SURFACE_VERTEX = `
  varying vec3 vLocal;
  varying vec3 vNormalV;
  varying vec3 vViewV;
  void main() {
    vLocal = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormalV = normalize(normalMatrix * normal);
    vViewV = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
const STAR_SURFACE_FRAGMENT = `
  uniform float uTime;
  uniform float uCells;  // the size of the cells: more is smaller
  uniform float uSpots;  // 0 to 1: how much of the surface is dark spot
  uniform vec3 uHot;
  uniform vec3 uMid;
  uniform vec3 uCool;
  uniform vec3 uTint;    // a tint over all (white: none), e.g. the shift of its light
  uniform float uFlare;  // 0 to 1: a flare breaks out round the direction uFlareDir
  uniform vec3 uFlareDir;
  varying vec3 vLocal;
  varying vec3 vNormalV;
  varying vec3 vViewV;
  ${NOISE_GLSL}
  void main() {
    vec3 n = normalize(vLocal);
    float mu = clamp(dot(normalize(vNormalV), normalize(vViewV)), 0.0, 1.0);
    vec3 p = n * uCells;
    // the cells: the noise is moved by another noise, so the pattern boils instead of sliding
    vec3 warp = vec3(noise(p + uTime * 0.04), noise(p + 7.3 - uTime * 0.03), noise(p + 3.1 + uTime * 0.035));
    float cells = fbm(p + warp * 1.6);
    float fine = noise(p * 4.0 + warp * 3.0 - uTime * 0.08);
    float spot = smoothstep(0.84 - 0.3 * uSpots, 0.88 - 0.3 * uSpots, noise(n * 3.1 + 11.0)) * step(0.01, uSpots); // a few small dark spots
    float heat = clamp(cells * 1.1 + fine * 0.25 - spot * 0.55, 0.0, 1.0);
    vec3 col = mix(uCool, uMid, smoothstep(0.2, 0.55, heat));
    col = mix(col, uHot, smoothstep(0.55, 0.85, heat));
    col *= 0.28 + 0.72 * pow(mu, 0.5);
    col += uMid * pow(1.0 - mu, 4.0) * 0.5;
    col += vec3(1.0, 0.92, 0.95) * uFlare * smoothstep(0.7, 0.97, dot(n, uFlareDir)) * (0.8 + 1.2 * fine) * 4.0;
    gl_FragColor = vec4(col * uTint, 1.0);
  }`;
function starSurface({ hot, mid, cool, cells = 3.0, spots = 0.3 }) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCells: { value: cells },
        uSpots: { value: spots },
        uHot: { value: new THREE.Color(hot) },
        uMid: { value: new THREE.Color(mid) },
        uCool: { value: new THREE.Color(cool) },
        uTint: { value: new THREE.Color(1, 1, 1) },
        uFlare: { value: 0 },
        uFlareDir: { value: new THREE.Vector3(0, 0, 1) },
      },
      vertexShader: STAR_SURFACE_VERTEX,
      fragmentShader: STAR_SURFACE_FRAGMENT,
    })
  );
}
// The glowing gas round a star (a corona), as a volume: soft streamers that thin out with the distance; uColor near the star, uEdge further out.
// uCore is the radius of the star inside the sphere of the fog (in its units).
const STAR_GAS_FRAGMENT = `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uEdge;
  ${VOLUME_RAY_GLSL}
  ${NOISE_GLSL}
  void main() {
    vec3 ro, rd;
    float t0, t1;
    if (!volumeRay(ro, rd, t0, t1)) discard;
    const int STEPS = ${VOLUME_STEPS};
    float dt = (t1 - t0) / float(STEPS);
    float t = t0 + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 col = vec3(0.0);
    for (int i = 0; i < STEPS; i++) {
      vec3 p = ro + rd * t;
      float r = length(p);
      float x = (r - uCore) / (1.0 - uCore);        // 0 at the star, 1 at the edge of the fog
      vec3 dir = p / max(r, 1e-4);
      float streak = noise(dir * 6.0 + vec3(0.0, 0.0, uTime * 0.015));  // along the rays: the noise depends on the direction only
      float puff = noise(p * 4.0 / uCore * 0.25 - uTime * 0.03);
      float d = exp(-x * 5.0) * (0.3 + 1.4 * smoothstep(0.45, 0.8, streak) * (0.4 + puff)) * (1.0 - smoothstep(0.85, 1.0, x));
      col += mix(uColor, uEdge, clamp(x * 1.5, 0.0, 1.0)) * d * dt / (1.0 - uCore);
      t += dt;
    }
    gl_FragColor = vec4(1.0 - exp(-col * 2.2), 1.0);
  }`;
function corona(radius, core, color, edge) {
  const mesh = volumeMesh(STAR_GAS_FRAGMENT, { uColor: { value: new THREE.Color(color) }, uEdge: { value: new THREE.Color(edge) } });
  mesh.material.uniforms.uCore.value = core / radius;
  mesh.scale.setScalar(radius);
  return mesh;
}
// A rocky or icy planet lit by its star (uStar, the star in world space; uLight its colour): two colours mixed by noise, ice towards the
// poles, a thin glowing edge of air where uAir > 0. What the surfaces of exoplanets look like nobody knows: an artist's picture.
const ROCKY_VERTEX = `
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  void main() {
    vLocal = position;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const ROCKY_FRAGMENT = `
  uniform vec3 uStar;
  uniform vec3 uLight;
  uniform vec3 uLow;
  uniform vec3 uHigh;
  uniform float uIce;
  uniform float uAir;
  uniform float uSeed;
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  ${NOISE_GLSL}
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 L = normalize(uStar - vWorld);
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 s = normalize(vLocal);
    float h = fbm(s * 2.6 + seedOffset(uSeed));
    float fine = noise(s * 11.0 + seedOffset(uSeed));
    vec3 col = mix(uLow, uHigh, smoothstep(0.38, 0.62, h + 0.15 * fine));
    float lat = abs(s.y) + 0.18 * (h - 0.5);
    col = mix(col, vec3(0.92, 0.94, 1.0), uIce * smoothstep(0.9 - 0.55 * uIce, 1.0 - 0.5 * uIce, lat));
    // a soft edge between day and night and the disc a little darker towards its edge, as in photos from space
    float cs = dot(n, L);
    float diff = mix(smoothstep(-0.06, 0.35, cs) * 0.25, pow(max(cs, 0.0), 0.9), smoothstep(0.0, 0.3, cs)) * mix(0.8, 1.0, pow(max(dot(n, V), 0.0), 0.35));
    vec3 lit = col * uLight * diff * 1.5 + col * 0.06; // the night side a little lit, as by the glow round the star
    float rim = pow(1.0 - max(dot(n, V), 0.0), 3.0) * smoothstep(-0.25, 0.35, dot(n, L));
    lit += uAir * rim * mix(uLight, vec3(0.55, 0.75, 1.0), 0.5);
    gl_FragColor = vec4(lit, 1.0);
  }`;
function rockyPlanet({ low, high, ice = 0, air = 0, seed = 1, light = 0xffffff }) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: {
        uStar: { value: new THREE.Vector3() },
        uLight: { value: new THREE.Color(light) },
        uLow: { value: new THREE.Color(low) },
        uHigh: { value: new THREE.Color(high) },
        uIce: { value: ice },
        uAir: { value: air },
        uSeed: { value: seed },
      },
      vertexShader: ROCKY_VERTEX,
      fragmentShader: ROCKY_FRAGMENT,
    })
  );
}
// a soft ring in the plane x/z (a zone, a path): uColor, strongest in the middle between inner and outer, with a slow shimmer
function softRing(inner, outer, color, strength = 0.25) {
  const geometry = new THREE.RingGeometry(inner, outer, 160, 4);
  geometry.rotateX(-Math.PI / 2);
  return new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uOn: { value: 0 }, uIn: { value: inner }, uOut: { value: outer }, uStrength: { value: strength } },
      vertexShader: `varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime, uOn, uIn, uOut, uStrength;
        uniform vec3 uColor;
        varying vec3 vPos;
        ${NOISE_GLSL}
        void main() {
          float r = length(vPos.xz);
          float x = (r - uIn) / (uOut - uIn);
          float band = smoothstep(0.0, 0.35, x) * (1.0 - smoothstep(0.65, 1.0, x));
          float shimmer = 0.7 + 0.6 * noise(vec3(vPos.xz * 1.5, uTime * 0.05));
          gl_FragColor = vec4(uColor * band * shimmer * uStrength * uOn, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
  );
}
function orbitLine(radius, color, opacity = 0.22) {
  const points = [];
  for (let i = 0; i <= 256; i++) points.push(new THREE.Vector3(Math.cos((i / 256) * 2 * Math.PI) * radius, 0, Math.sin((i / 256) * 2 * Math.PI) * radius));
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
}
// the size of one unit of a model so that a radius of `extent` units fills `deg` degrees of the view from the eye (less on a narrow phone)
const modelUnit = (point, eye, extent, deg) => (point.distanceTo(eye) * Math.tan((IS_MOBILE ? deg * 0.6 : deg) * DEG)) / extent;

// ---- TRAPPIST-1 (the discovery "trappist-1", "view:trappist")
// Its place from SIMBAD (ICRS, J2000: RA 23h 06m 29.37s, Dec -05 deg 02 min 29.0 s; parallax 80.21 mas, so 40.7 light years; NASA says about
// 40). An ultracool red dwarf, 8 % of the mass of the Sun, barely bigger than Jupiter (ESO, eso1706), 2566 K by the NASA table: a boiling
// dark red star in its glowing gas, and the seven planets b to h on their orbits, e, f and g in the habitable zone (ESO), a soft green ring.
// The periods are the real ones from the NASA table (stars.json), sped up: b goes round in 12 seconds. Not to scale: the planets are drawn
// 3 times too big next to their star (their real sizes against it from the table) and the orbits pushed apart (all would fit inside the
// orbit of Mercury, NASA). The colours of the planets are made up: nobody knows their surfaces. The caption says all that.
const TRAPPIST = { ra: (23 + 6 / 60 + 29.368 / 3600) * 15, dec: -(5 + 2 / 60 + 29.04 / 3600), ly: 40.66 };
const TRAPPIST_LOOKS = {
  b: { low: 0x2a1a14, high: 0x6b3a26, seed: 3 },
  c: { low: 0x3d3029, high: 0x7a6656, seed: 5 },
  d: { low: 0x5a4430, high: 0x9c8462, seed: 8, ice: 0.1, air: 0.2 },
  e: { low: 0x183150, high: 0x6d6254, seed: 13, ice: 0.35, air: 0.6 },
  f: { low: 0x6f8296, high: 0xd9dde4, seed: 21, ice: 0.6, air: 0.45 },
  g: { low: 0x7f8ea2, high: 0xe6e9ee, seed: 34, ice: 0.8, air: 0.45 },
  h: { low: 0x8d9198, high: 0xeceef1, seed: 55, ice: 1, air: 0.1 },
};
EXHIBITS.trappist = {
  note: "trappistNote",
  label: () => `TRAPPIST-1 · ${fmt(TRAPPIST.ly, 1)} ${UI[lang].lightYears}`,
  place: () => nearStar(TRAPPIST),
  build(point, eye) {
    const host = stars.find((s) => s.hostname === "TRAPPIST-1");
    const planets = host.planets.filter((p) => p.pl_orbper && p.pl_orbsmax).sort((a, b) => a.pl_orbper - b.pl_orbper);
    const earthInStar = 1 / (host.st_rad * 109.1); // the radius of the Earth in radii of the star (about 1/13)
    const firstA = planets[0].pl_orbsmax;
    const orbitOf = (p) => 2.3 * (p.pl_orbsmax / firstA) ** 0.6; // pushed apart: the real ratio is 1 to 5.4, here 1 to 2.7
    const group = new THREE.Group();
    const star = starSurface({ hot: 0xffc27a, mid: 0xf0521f, cool: 0x8a1a08, cells: 4.2, spots: 0.08 });
    const glow = corona(2.8, 1, 0xff5a24, 0x6a0c06);
    const halo = starGlow(0xff6a3a, 1);
    const plane = new THREE.Group(); // the orbits, a little tilted towards the camera
    const zone = softRing(0, 1, 0x4dff8a, 0.09); // set below from e and g
    const bodies = planets.map((p) => {
      const letter = p.pl_name.slice(-1);
      const body = rockyPlanet({ ...TRAPPIST_LOOKS[letter], light: 0xff8a5c });
      const size = p.pl_rade * earthInStar * 2; // twice too big for the orbit view, the star in its true size
      body.scale.setScalar(size);
      const orbit = orbitLine(orbitOf(p), 0xffa27a);
      plane.add(body, orbit);
      return { body, orbit, size, rade: p.pl_rade, letter, r: orbitOf(p), period: p.pl_orbper, phase: letter.charCodeAt(0) * 2.39 };
    });
    const inZone = planets.filter((p) => "efg".includes(p.pl_name.slice(-1)));
    if (inZone.length === 3) {
      const [e, , g] = inZone.map(orbitOf);
      zone.geometry.dispose();
      zone.geometry = new THREE.RingGeometry(e - 0.45, g + 0.45, 160, 4).rotateX(-Math.PI / 2);
      zone.material.uniforms.uIn.value = e - 0.45;
      zone.material.uniforms.uOut.value = g + 0.45;
      plane.add(zone);
    }
    plane.rotation.set(0.36, 0, 0.12);
    group.add(star, glow, halo, plane);
    group.position.copy(point);
    const unit = modelUnit(point, eye, orbitOf(planets.at(-1)) + 0.4, 26);
    group.scale.setScalar(unit);
    group.lookAt(eye);
    for (const layer of halo.children) layer.material.uniforms.uSize.value *= unit * 7;
    // behind the button: all seven side by side with the Earth, every size in the true ratio (radii from the NASA catalogue)
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load("textures/earth_day.jpg") }));
    earth.material.map.colorSpace = THREE.SRGBColorSpace;
    earth.visible = false;
    group.add(earth);
    const row = [{ rade: 1, name: UI[lang].earthShort }, ...bodies.map((b) => ({ rade: b.rade, name: b.letter }))];
    const tags = row.map((r) => {
      const tag = labelSprite(`${r.name} ${fmt(r.rade, 2)}`, 128); // radius in radii of the Earth
      tag.center.set(0.5, 3);
      tag.userData.always = true;
      tag.visible = false;
      return tag;
    });
    const words = ({ de: ["▶ Neben der Erde vergleichen", "■ Zurück zu den Bahnen"], ja: ["▶ 地球と並べて比べる", "■ 軌道に戻る"], bg: ["▶ Сравни със Земята", "■ Обратно към орбитите"] })[lang] ?? ["▶ Compare with the Earth", "■ Back to the orbits"];
    const button = toggleButton(group, words[0], words[1]);
    group.userData = { star, glow, halo, zone, bodies, earth, tags, button, on: null, off: null, mix: 0, firstPeriod: planets[0].pl_orbper, extraMarks: tags };
    group.userData.stage = (id) => {
      clearTimeout(group.userData.back);
      setToggle(group, id === "trappistsizes");
      if (id === "trappistsizes") group.userData.back = setTimeout(() => group.parent && setToggle(group, false), 6000);
    };
    return group;
  },
  // the star boils, the planets go round with their real rhythm (b in 12 s), the orbits and then the green zone fade in
  step(model, t, now) {
    const { star, glow, halo, zone, bodies, firstPeriod } = model.userData;
    star.material.uniforms.uTime.value = now;
    glow.material.uniforms.uTime.value = now;
    zone.material.uniforms.uTime.value = now;
    zone.material.uniforms.uOn.value = THREE.MathUtils.smoothstep(t, 4, 8);
    for (const [i, layer] of halo.children.entries()) layer.material.uniforms.uOpacity.value = i === 0 ? 0.55 : 0.2;
    setEye(glow);
    const starWorld = star.getWorldPosition(trappistTmp);
    const orbitsOn = THREE.MathUtils.smoothstep(t, 0.5, 4);
    const data = model.userData;
    data.mix += ((data.on !== null && data.off === null ? 1 : 0) - data.mix) * (REDUCED_MOTION ? 1 : 0.05);
    const mix = data.mix < 0.001 ? 0 : data.mix;
    const group = star.parent;
    group.updateWorldMatrix(true, true);
    // two rows of four facing the camera, lit from the front left
    const spot = (i) => new THREE.Vector3(((i % 4) - 1.5) * 2.6, i < 4 ? 1.8 : -1.8, 1.5);
    const lamp = group.localToWorld(new THREE.Vector3(-30, 12, 40));
    const size = (rade) => rade * 0.8;
    star.visible = glow.visible = zone.visible = mix < 0.5;
    for (const layer of halo.children) layer.material.uniforms.uOpacity.value *= 1 - mix;
    for (const [i, b] of bodies.entries()) {
      const a = b.phase + (now / (12 * (b.period / firstPeriod))) * 2 * Math.PI;
      b.body.position.set(Math.cos(a) * b.r, 0, -Math.sin(a) * b.r);
      if (mix) b.body.position.lerp(b.body.parent.worldToLocal(group.localToWorld(spot(i + 1))), mix);
      b.body.scale.setScalar(b.size + (size(b.rade) - b.size) * mix);
      b.body.material.uniforms.uStar.value.copy(starWorld).lerp(lamp, mix);
      b.orbit.material.opacity = 0.2 * orbitsOn * (1 - mix);
    }
    data.earth.visible = mix > 0.05;
    data.earth.position.copy(spot(0));
    data.earth.scale.setScalar(size(1) * mix);
    for (const [i, tag] of data.tags.entries()) {
      tag.visible = mix > 0.9;
      tag.position.copy(group.localToWorld(spot(i)));
    }
  },
};
const trappistTmp = new THREE.Vector3();

// A gas giant lit by its star (uStar in world space, uLight its colour): bands along the latitudes, stirred by noise, and on the night side a
// faint glow of its own heat (uHeat, black for a cold one). An artist's picture: nobody has seen the clouds of an exoplanet.
const GIANT_FRAGMENT = `
  uniform vec3 uStar;
  uniform vec3 uLight;
  uniform vec3 uDark;
  uniform vec3 uBright;
  uniform vec3 uHeat;
  uniform float uTime;
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  ${NOISE_GLSL}
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 L = normalize(uStar - vWorld);
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 s = normalize(vLocal);
    float stir = fbm(vec3(s.x * 2.0 + uTime * 0.01, s.y * 9.0, s.z * 2.0));
    float bands = 0.5 + 0.5 * sin(s.y * 15.0 + stir * 3.0);
    vec3 col = mix(uDark, uBright, bands);
    // a soft edge between day and night and the disc a little darker towards its edge, as in photos from space
    float cs = dot(n, L);
    float diff = mix(smoothstep(-0.06, 0.35, cs) * 0.25, pow(max(cs, 0.0), 0.9), smoothstep(0.0, 0.3, cs)) * mix(0.8, 1.0, pow(max(dot(n, V), 0.0), 0.35));
    vec3 lit = col * uLight * diff * 1.4;
    lit += uHeat * (1.0 - smoothstep(0.0, 0.3, dot(n, L))) * (0.6 + 0.4 * stir);
    float rim = pow(1.0 - max(dot(n, V), 0.0), 2.5) * smoothstep(-0.2, 0.3, dot(n, L));
    lit += rim * uLight * 0.35;
    gl_FragColor = vec4(lit, 1.0);
  }`;
function gasGiant({ dark, bright, heat = 0x000000, light = 0xffffff }) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: {
        uStar: { value: new THREE.Vector3() },
        uLight: { value: new THREE.Color(light) },
        uDark: { value: new THREE.Color(dark) },
        uBright: { value: new THREE.Color(bright) },
        uHeat: { value: new THREE.Color(heat) },
        uTime: { value: 0 },
      },
      vertexShader: ROCKY_VERTEX,
      fragmentShader: GIANT_FRAGMENT,
    })
  );
}
// A strip of the spectrum of a star, red at the left, violet at the right, with dark lines; uShift moves the lines (positive: towards blue).
function spectrumStrip(width, height) {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.ShaderMaterial({
      uniforms: { uShift: { value: 0 }, uOn: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uShift, uOn;
        varying vec2 vUv;
        vec3 hue(float x) { return clamp(abs(mod(x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
        float line(float u, float at, float w, float k) { return 1.0 - k * exp(-pow((u - at) / w, 2.0)); }
        void main() {
          float x = vUv.x;
          vec3 col = hue(x * 0.78) * 0.95;
          float u = x + uShift;
          float lines = line(u, 0.18, 0.004, 0.9) * line(u, 0.31, 0.003, 0.7) * line(u, 0.47, 0.005, 0.95)
                      * line(u, 0.58, 0.003, 0.6) * line(u, 0.72, 0.004, 0.85) * line(u, 0.86, 0.003, 0.7);
          float edge = smoothstep(0.0, 0.04, x) * smoothstep(1.0, 0.96, x) * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
          gl_FragColor = vec4(col * lines * edge * uOn, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
}

// ---- 51 Pegasi b (the discovery "51-peg-b", "view:peg51")
// Its place from SIMBAD (ICRS, J2000: RA 22h 57m 27.98s, Dec +20 deg 46 min 07.8 s; parallax 64.40 mas, so 50.6 light years; NASA says about
// 50). A star of class G (NASA), 1.19 radii of the Sun by the NASA table, boiling yellow; a hot gas giant goes round it in 4.2 days at
// 0.052 AU (NASA). The star and the distance are drawn to scale with each other, the planet four times too big (its radius, 1.26 Jupiters, is an
// estimate, NASA). Its year takes 16 seconds. The star swings round the common centre against the planet (much exaggerated), its light turns
// a little bluer when it comes towards us and redder when it goes away, and a strip of its spectrum below shows the dark lines going to and
// fro: that is how the planet was found (radial velocity, NASA). The colours of the planet are made up; the caption says all that.
const PEG51 = { ra: (22 + 57 / 60 + 27.98 / 3600) * 15, dec: 20 + 46 / 60 + 7.8 / 3600, ly: 50.64 };
const PEG51_YEAR = 16; // seconds for one orbit of 4.2 days
// A hot gas giant close by its star (an artist's picture): bands torn by fast winds, whirls, a day side that glows with heat, a night side
// where the deep heat shows through dark clouds, and a rim of glowing air.
const HOT_GIANT_FRAGMENT = `
  uniform vec3 uStar;
  uniform float uTime;
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  ${NOISE_GLSL}
  float swirl(vec3 p) { return 0.5 * noise(p) + 0.27 * noise(p * 2.03) + 0.15 * noise(p * 4.01) + 0.08 * noise(p * 8.05); }
  void main() {
    vec3 p = normalize(vLocal);
    // the whole ball turns as one: nothing is sheared further and further, so the pattern never gets drawn out
    float c0 = cos(uTime * 0.06), s0 = sin(uTime * 0.06);
    vec3 q = vec3(c0 * p.x - s0 * p.z, p.y, s0 * p.x + c0 * p.z);
    // wavy borders of the bands, and slow churning inside them
    float wave = swirl(q * 4.0 + vec3(0.0, uTime * 0.015, 0.0)) - 0.5;
    float churn = swirl(q * 9.0 + wave * 1.5 - vec3(uTime * 0.02, 0.0, 0.0));
    float lat = q.y + wave * 0.11 + (churn - 0.5) * 0.04;
    // broad and narrow bands by latitude
    float broad = noise(vec3(lat * 6.5, 3.7, 1.3));
    float narrow = noise(vec3(lat * 19.0, 8.1, 4.2));
    float band = clamp(broad * 0.72 + narrow * 0.28 + (churn - 0.5) * 0.22, 0.0, 1.0);
    vec3 col = mix(vec3(0.20, 0.07, 0.05), vec3(0.55, 0.22, 0.09), smoothstep(0.25, 0.45, band));
    col = mix(col, vec3(0.85, 0.52, 0.25), smoothstep(0.45, 0.6, band));
    col = mix(col, vec3(0.96, 0.82, 0.6), smoothstep(0.62, 0.78, band));
    col *= 0.86 + 0.28 * churn;
    // a few oval storms, round and clean, with a pale rim and a gently wound middle
    for (int i = 0; i < 3; i++) {
      float f = float(i);
      vec3 c = normalize(vec3(cos(f * 2.2 + 0.5), 0.42 * sin(f * 2.6 + 0.9), sin(f * 2.2 + 0.5)));
      vec3 d = q - c;
      float size = 0.2 - 0.04 * f;
      float r = length(vec3(d.x, d.y * 1.9, d.z)) / size;
      if (r < 1.3) {
        float a = atan(d.y * 1.9, dot(d, normalize(cross(vec3(0.0, 1.0, 0.0), c))));
        float arms = 0.5 + 0.5 * sin(a * 2.0 + r * 7.0 - uTime * 0.7 + churn * 2.0);
        vec3 storm = mix(vec3(0.5, 0.13, 0.06), vec3(0.93, 0.6, 0.34), arms * smoothstep(0.1, 0.8, r));
        col = mix(col, storm, 1.0 - smoothstep(0.75, 1.0, r));
        col = mix(col, vec3(0.98, 0.88, 0.7), 0.6 * exp(-pow((r - 1.05) / 0.12, 2.0)));
      }
    }
    vec3 n = normalize(vNormalW);
    vec3 L = normalize(uStar - vWorld);
    vec3 V = normalize(cameraPosition - vWorld);
    float sun = dot(n, L);
    float day = smoothstep(-0.12, 0.55, sun);
    float mu = max(dot(n, V), 0.0);
    // one and the same pattern in every light: the star only lights it, softly rolled off so the pale bands do not burn out
    vec3 lit = col * day * 1.05 * (0.45 + 0.55 * mu) * (0.65 + 0.35 * max(sun, 0.0));
    float crack = pow(1.0 - abs(2.0 * swirl(q * 6.0 + wave) - 1.0), 7.0);
    lit += vec3(0.9, 0.16, 0.02) * (crack * 0.12 + smoothstep(0.3, 0.75, 1.0 - band) * 0.12) * (1.0 - day); // the dark bands glow faintly, a gas planet, not a lava one
    lit += mix(vec3(0.5, 0.06, 0.02), vec3(1.0, 0.72, 0.38), day) * pow(1.0 - mu, 3.0) * 0.9;
    gl_FragColor = vec4(lit, 1.0);
  }`;
// High clouds with depth round a hot giant: along each line of sight through a thin shell the cloud is summed up in steps, and each step
// looks a little towards the star to see how much light reaches it. So the clouds stand above the ball, shade each other and glow at the rim.
function cloudShell() {
  return new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: { uStar: { value: new THREE.Vector3() }, uTime: { value: 0 } },
      vertexShader: `
        uniform vec3 uStar;
        varying vec3 vPos, vEye, vStar;
        void main() {
          mat4 back = inverse(modelMatrix);
          vPos = position;
          vEye = (back * vec4(cameraPosition, 1.0)).xyz;
          vStar = (back * vec4(uStar, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vPos, vEye, vStar;
        ${NOISE_GLSL}
        float cloud(vec3 p) {
          float h = (length(p) - 1.0) / 0.12;
          if (h < 0.0 || h > 1.0) return 0.0;
          float c = cos(uTime * 0.085), s = sin(uTime * 0.085);
          vec3 q = vec3(c * p.x - s * p.z, p.y * 2.8, s * p.x + c * p.z);
          float n = 0.55 * noise(q * 5.0) + 0.3 * noise(q * 11.0 + uTime * 0.05) + 0.15 * noise(q * 23.0);
          return smoothstep(0.5 + 0.22 * h, 0.78, n) * (1.0 - h * h);
        }
        void main() {
          vec3 dir = normalize(vPos - vEye);
          float b = dot(vEye, dir);
          float far = b * b - dot(vEye, vEye) + 1.2544;
          if (far < 0.0) discard;
          float t0 = -b - sqrt(far), t1 = -b + sqrt(far);
          float core = b * b - dot(vEye, vEye) + 1.0;
          if (core > 0.0) t1 = -b - sqrt(core);
          vec3 L = normalize(vStar);
          float step_ = (t1 - t0) / 18.0;
          vec3 sum = vec3(0.0);
          float seen = 1.0;
          for (int i = 0; i < 18; i++) {
            vec3 p = vEye + dir * (t0 + step_ * (float(i) + 0.5));
            float d = cloud(p);
            float h = (length(p) - 1.0) / 0.12;
            float day = smoothstep(-0.18, 0.5, dot(normalize(p), L));
            if (d > 0.01) {
              float shade = exp(-cloud(p + L * 0.05) * 2.6);
              float a = 1.0 - exp(-d * step_ * 22.0);
              vec3 col = mix(vec3(0.35, 0.05, 0.02) * 0.35, mix(vec3(0.62, 0.28, 0.13), vec3(1.0, 0.86, 0.66), shade), day);
              sum += seen * a * col;
              seen *= 1.0 - a;
            }
            // the thin glowing air
            sum += seen * mix(vec3(0.12, 0.015, 0.0), vec3(1.0, 0.45, 0.17), day) * step_ * 0.55 * (1.0 - clamp(h, 0.0, 1.0));
          }
          gl_FragColor = vec4(sum, 1.0 - seen);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    })
  );
}
// The birthday race at 51 Pegasi b: every orbit is a birthday there, with a small firework at the line, while the Earth, in the same
// time, has hardly moved. With a date of birth entered in "You in the cosmos" (kept only in this browser) it counts one's own age there,
// else that of someone aged 30.
function birthdayRace(p, r) {
  const birth = storedBirthDate();
  const days = birth ? (Date.now() - Date.UTC(birth.year, birth.month - 1, birth.day)) / 864e5 : 30 * 365.25;
  const age = Math.floor(days / p.pl_orbper);
  const words = find4(
    [(n) => (birth ? `There you would be ${n} years old` : `Aged 30 on Earth, there you are ${n}`), (k) => `Birthdays since you arrived: ${k}`, (x) => `Earth, same time: ${x} % of one orbit`],
    [(n) => (birth ? `Dort wärst du jetzt ${n} Jahre alt` : `Mit 30 wärst du dort ${n} Jahre alt`), (k) => `Geburtstage seit deiner Ankunft: ${k}`, (x) => `Erde, gleiche Zeit: ${x} % einer Runde`],
    [(n) => (birth ? `そこでのあなたは${n}歳` : `地球で30歳なら、そこでは${n}歳`), (k) => `到着してからの誕生日: ${k}`, (x) => `同じ時間の地球: 1周の${x} %`],
    [(n) => (birth ? `Там щеше да си на ${n} години` : `На 30 тук, там си на ${n}`), (k) => `Рождени дни, откакто пристигна: ${k}`, (x) => `Земята за същото време: ${x} % от обиколката`]
  );
  const canvas = document.createElement("canvas");
  canvas.width = 560;
  canvas.height = 172;
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), sizeAttenuation: false, depthTest: false, transparent: true }));
  sign.scale.set(0.62, (0.62 * 172) / 560, 1);
  // fireworks as at night: rockets climb from the line with a tail of sparks, open one after the other into a ball of sparks
  // that leave streaks, slow down, sink and glitter as they die
  const dot = document.createElement("canvas");
  dot.width = dot.height = 32;
  const d = dot.getContext("2d");
  const soft = d.createRadialGradient(16, 16, 0, 16, 16, 16);
  soft.addColorStop(0, "rgba(255,255,255,1)");
  soft.addColorStop(0.3, "rgba(255,255,255,0.85)");
  soft.addColorStop(1, "rgba(255,255,255,0)");
  d.fillStyle = soft;
  d.fillRect(0, 0, 32, 32);
  const random = mulberry(51);
  const SPARKS = IS_MOBILE ? 70 : 130, TAIL = 7, RISE = 0.55, LIFE = 1.7;
  const shells = [[0, 0, 1.7, 0.08], [0.42, -1.5, 2.5, 0.55], [0.8, 1.4, 2.2, 0.92], [1.15, 0.3, 3.1, 0.33]].map(([late, x, y, hue]) => ({
    late, x, y,
    color: new THREE.Color().setHSL(hue, 1, 0.6),
    ways: Array.from({ length: SPARKS }, () => new THREE.Vector3().randomDirection().multiplyScalar(0.75 + random() * 0.35)),
  }));
  const count = shells.length * SPARKS * TAIL;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const burst = new THREE.Points(geometry, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: IS_MOBILE ? 7 : 9, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
  burst.frustumCulled = false;
  burst.position.set(Math.cos(0.6) * r, 0, -Math.sin(0.6) * r); // where the planet started: the line of the race
  burst.scale.setScalar(2.4);
  burst.renderOrder = 20; // in front of the sign, so no rocket vanishes behind it
  const white = new THREE.Color(0xfff2d0), c = new THREE.Color();
  const fire = (since) => {
    const at = geometry.attributes.position.array, col = geometry.attributes.color.array;
    let i = 0;
    for (const s of shells) {
      const age = since - s.late;
      for (let k = 0; k < SPARKS; k++) {
        for (let j = 0; j < TAIL; j++, i += 3) {
          const when = age - j * 0.045; // each spark of the tail is where the first one was a moment ago
          let light = 0;
          if (when > 0 && when < RISE) {
            // the rocket: only a few of the sparks, close together
            if (k < 4) {
              const up = 1 - (1 - when / RISE) ** 2;
              at[i] = s.x * up + (k - 1.5) * 0.012 * j;
              at[i + 1] = s.y * up;
              at[i + 2] = 0;
              c.copy(white);
              light = 0.8 * (1 - j / TAIL);
            }
          } else if (when >= RISE && when < RISE + LIFE) {
            const b = when - RISE;
            const out = 1.35 * (1 - Math.exp(-b * 3.2));
            const w = s.ways[k];
            at[i] = s.x + w.x * out;
            at[i + 1] = s.y + w.y * out - 0.3 * b * b;
            at[i + 2] = w.z * out;
            c.copy(white).lerp(s.color, Math.min(1, b * 4));
            light = (1 - b / LIFE) * (1 - j / TAIL) ** 1.5;
            if (b > 0.9 && Math.sin(k * 12.9 + b * 40) < 0) light *= 0.25; // the glitter at the end
          }
          col[i] = c.r * light;
          col[i + 1] = c.g * light;
          col[i + 2] = c.b * light;
        }
      }
    }
    geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true;
  };
  let said = "";
  const step = (laps, shown) => {
    const done = Math.floor(laps), since = (laps - done) * PEG51_YEAR; // seconds since the last birthday
    burst.visible = done > 0 && shown && !REDUCED_MOTION;
    if (burst.visible) fire(since);
    sign.visible = shown;
    const earth = (laps * p.pl_orbper) / 365.25; // of one orbit
    const percent = fmt((earth % 1) * 100, 1);
    // the number jumps up when it grows: bigger and white at first, then it settles in gold, with a "+1" floating away
    const pop = done > 0 && !REDUCED_MOTION ? Math.max(0, 1 - since / 0.9) : 0;
    const key = `${done} ${percent} ${Math.round(pop * 30)}`;
    if (said === key) return;
    said = key;
    const g = canvas.getContext("2d");
    g.clearRect(0, 0, 560, 172);
    g.fillStyle = "rgba(8,12,24,0.76)";
    g.beginPath();
    g.roundRect(0, 0, 560, 172, 18);
    g.fill();
    const [before, after] = words[0]("|").split("|");
    g.textAlign = "left";
    g.fillStyle = "#ffe2a0";
    g.font = "600 22px system-ui, sans-serif";
    g.fillText(before.trim(), 18, 32, 524);
    const number = fmt(age + done);
    g.font = "800 54px system-ui, sans-serif";
    const wide = g.measureText(number).width;
    g.save();
    g.translate(18 + wide / 2, 70);
    g.scale(1 + 0.35 * pop * pop, 1 + 0.35 * pop * pop);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "#ffb020";
    g.shadowBlur = 30 * pop;
    g.fillStyle = pop > 0.6 ? "#ffffff" : "#ffd25e";
    g.fillText(number, 0, 0);
    g.restore();
    g.fillStyle = "#ffe2a0";
    g.font = "600 24px system-ui, sans-serif";
    g.fillText(after.trim(), 38 + wide, 86, 440 - wide);
    if (pop > 0) {
      g.globalAlpha = pop;
      g.fillStyle = "#7dffb0";
      g.font = "800 34px system-ui, sans-serif";
      g.textAlign = "right";
      g.fillText("+1", 536, 40 + 40 * pop);
      g.globalAlpha = 1;
      g.textAlign = "left";
    }
    g.fillStyle = "#ffffff";
    g.font = "500 20px system-ui, sans-serif";
    g.fillText(words[1](fmt(done)), 18, 128, 470);
    g.fillText(words[2](percent), 18, 156, 470);
    // the Earth on its orbit, in the same time
    g.strokeStyle = "rgba(255,255,255,0.4)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(524, 132, 22, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#6fb4ff";
    g.beginPath();
    g.arc(524 + Math.cos(earth * Math.PI * 2) * 22, 132 - Math.sin(earth * Math.PI * 2) * 22, 6, 0, Math.PI * 2);
    g.fill();
    sign.material.map.needsUpdate = true;
  };
  return { sign, burst, step };
}
EXHIBITS.peg51 = {
  note: "peg51Note",
  label: () => `51 Pegasi · ${fmt(PEG51.ly, 1)} ${UI[lang].lightYears}`,
  // seen from a little higher up
  place() {
    const { point, eye } = nearStar(PEG51);
    const back = eye.clone().sub(point);
    const right = back.clone().cross(camera.up).normalize();
    return { point, eye: point.clone().add(back.applyAxisAngle(right, 0.25)) };
  },
  build(point, eye) {
    const host = stars.find((s) => s.hostname === "51 Peg");
    const p = host.planets[0];
    const r = (p.pl_orbsmax / (host.st_rad * 0.00465047)); // the orbit in radii of the star (about 9.4)
    const group = new THREE.Group();
    const wobble = new THREE.Group(); // the star and its gas swing round the common centre
    const star = starSurface({ hot: 0xfff6dc, mid: 0xffc65a, cool: 0xa8551a, cells: 7, spots: 0.05 });
    const glow = corona(2.6, 1, 0xffcf70, 0x7a3a10);
    const halo = starGlow(0xffe2a0, 1);
    wobble.add(star, glow, halo);
    const plane = new THREE.Group();
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(1, 128, 96),
      new THREE.ShaderMaterial({ uniforms: { uStar: { value: new THREE.Vector3() }, uTime: { value: 0 } }, vertexShader: ROCKY_VERTEX, fragmentShader: HOT_GIANT_FRAGMENT })
    );
    planet.scale.setScalar((p.pl_rade / 109.1 / host.st_rad) * 4);
    const air = cloudShell();
    planet.add(air);
    const orbit = orbitLine(r, 0xffd9a0);
    const race = birthdayRace(p, r);
    plane.add(planet, orbit, race.burst);
    plane.rotation.set(0.22, 0, 0.08);
    const spectrum = spectrumStrip(7, 0.45);
    spectrum.position.set(0, -3.1, 0);
    group.add(wobble, plane, spectrum);
    group.position.copy(point);
    const unit = modelUnit(point, eye, r + 0.8, 24);
    group.scale.setScalar(unit);
    group.lookAt(eye);
    for (const layer of halo.children) layer.material.uniforms.uSize.value *= unit * 6;
    // the button: the planet stands still for a moment and the camera flies close to it
    const words = ({ de: ["▶ Zum heißen Riesen", "◀ Zurück zum Stern"], ja: ["▶ 灼熱の巨大惑星へ", "◀ 恒星に戻る"], bg: ["▶ Към горещия гигант", "◀ Обратно към звездата"] })[lang] ?? ["▶ To the hot giant", "◀ Back to the star"];
    let nearest = 0;
    const button = toggleButton(group, words[0], words[1], (going) => {
      if (!going) {
        controls.minDistance = nearest;
        return flyToView({ position: eye.clone(), target: point.clone() }, 3500);
      }
      nearest = controls.minDistance;
      const at = planet.getWorldPosition(new THREE.Vector3());
      const size = planet.getWorldScale(new THREE.Vector3()).x;
      const toStar = star.getWorldPosition(new THREE.Vector3()).sub(at).normalize();
      const side = toStar.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
      if (side.dot(eye.clone().sub(at)) < 0) side.negate();
      const from = toStar.multiplyScalar(0.45).addScaledVector(side, 0.9).add(new THREE.Vector3(0, 0.2, 0)).normalize();
      controls.minDistance = size * 1.5;
      flyToView({ position: at.clone().addScaledVector(from, size * (camera.aspect < 0.9 ? 6.5 : 4)), target: at }, 4000);
    });
    race.sign.position.copy(point).add(new THREE.Vector3(0, unit * 7.8, 0));
    group.userData = { race, extraMarks: [race.sign], air, star, glow, halo, wobble, plane, planet, orbit, spectrum, r, button, on: null, off: null, clock: null, last: null, near: Math.min(0.01, unit * 0.06) };
    return group;
  },
  step(model, t, now) {
    const { star, glow, halo, wobble, plane, planet, orbit, spectrum, r } = model.userData;
    // the orbit runs on its own clock, which stops while the camera is at the planet
    const data = model.userData;
    const close = data.on !== null && data.off === null;
    data.clock = data.clock === null ? now : data.clock + (close ? 0 : Math.max(0, Math.min(0.1, now - data.last)));
    data.born ??= data.clock;
    data.last = now;
    data.race.step((data.clock - data.born) / PEG51_YEAR, !close && !flight && t > 1.5);
    star.material.uniforms.uTime.value = now;
    glow.material.uniforms.uTime.value = now;
    planet.material.uniforms.uTime.value = model.userData.air.material.uniforms.uTime.value = now;
    for (const [i, layer] of halo.children.entries()) layer.material.uniforms.uOpacity.value = i === 0 ? 0.6 : 0.22;
    const a = 0.6 + ((data.clock - data.born) / PEG51_YEAR) * 2 * Math.PI;
    planet.position.set(Math.cos(a) * r, 0, -Math.sin(a) * r);
    // the star on the other side of the common centre, much exaggerated (in the plane of the orbit, tilted with it)
    const on = THREE.MathUtils.smoothstep(t, 2, 6);
    wobble.position.set(-Math.cos(a) * 0.35 * on, 0, Math.sin(a) * 0.35 * on).applyEuler(plane.rotation);
    // its speed towards the camera (+z of the model): positive, it comes nearer and its light is bluer
    const towards = Math.cos(a) * Math.cos(plane.rotation.x) * on;
    star.material.uniforms.uTint.value.setRGB(1 - 0.12 * towards, 1, 1 + 0.18 * towards);
    spectrum.material.uniforms.uShift.value = 0.025 * towards;
    spectrum.material.uniforms.uOn.value = close ? 0 : THREE.MathUtils.smoothstep(t, 3, 6);
    orbit.material.opacity = 0.25 * THREE.MathUtils.smoothstep(t, 0.5, 3);
    setEye(glow);
    planet.material.uniforms.uStar.value.copy(star.getWorldPosition(trappistTmp));
    model.userData.air.material.uniforms.uStar.value.copy(trappistTmp);
  },
};

// The wave of a flare: a thin shell that grows from the star outwards and fades; it glows at its edge (seen at a slant) and is ragged.
function flareShell(color) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(1, 128, 96),
    new THREE.ShaderMaterial({
      uniforms: { uOn: { value: 0 }, uTime: { value: 0 }, uColor: { value: new THREE.Color(color) } },
      vertexShader: `
        varying vec3 vNormalV;
        varying vec3 vViewV;
        varying vec3 vLocal;
        void main() {
          vLocal = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewV = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float uOn, uTime;
        uniform vec3 uColor;
        varying vec3 vNormalV;
        varying vec3 vViewV;
        varying vec3 vLocal;
        ${NOISE_GLSL}
        void main() {
          float slant = 1.0 - abs(dot(normalize(vNormalV), normalize(vViewV)));
          float edge = pow(slant, 3.0);
          vec3 q = normalize(vLocal);
          float rag = 0.4 + 0.9 * noise(q * 5.0 + uTime * 0.2);
          // threads: thin bright lines where the noise crosses its middle, in two sizes, drifting
          vec3 warp = q + 0.18 * vec3(noise(q * 4.0), noise(q * 4.0 + 5.0), noise(q * 4.0 + 9.0));
          float wide = pow(1.0 - abs(2.0 * noise(warp * 11.0 + uTime * 0.35) - 1.0), 7.0);
          float thin = pow(1.0 - abs(2.0 * noise(warp * 29.0 - uTime * 0.5) - 1.0), 9.0);
          float threads = wide * 1.1 + thin * 0.8;
          float front = pow(slant, 9.0) * 1.4; // the sharp front at the edge of the shell
          float ripples = 0.75 + 0.25 * sin(slant * 70.0 - uTime * 4.0 + noise(q * 8.0) * 6.0);
          float light = edge * rag * ripples + front + threads * (0.07 + 0.9 * pow(slant, 1.6));
          gl_FragColor = vec4(uColor * light * uOn, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
}

// ---- Proxima Centauri b (the discovery "proxima-cen-b", "view:proxima")
// Its place from SIMBAD (ICRS, J2000: RA 14h 29m 42.95s, Dec -62 deg 40 min 46.2 s; parallax 768.07 mas, so 4.25 light years; the NASA table
// says 4.24). A small red dwarf (ESO, eso1629), 2900 K by the NASA table, boiling dark orange in its glowing gas. Proxima b goes round it in
// 11.2 days in a pale red light (ESO), here in 60 seconds; inside it the smaller Proxima d (NASA table), in the same rhythm. Every 16 seconds
// the star flares: a bright patch on its surface and a wave that runs outwards and lights the planets for a moment (the star sends out strong
// ultraviolet and X-ray flares, ESO; look and timing are made up). Not to scale: the orbits are far too close (Proxima b is about 7 million km
// from its star, ESO) and the planets about 8 times too big. The surfaces are made up; the caption says all that.
const PROXIMA = { ra: (14 + 29 / 60 + 42.946 / 3600) * 15, dec: -(62 + 40 / 60 + 46.16 / 3600), ly: 4.25 };
const PROXIMA_YEAR = 60; // seconds for the 11.2 days of Proxima b
const PROXIMA_FLARE = 16; // seconds from one flare to the next
const PROXIMA_LOOKS = {
  b: { low: 0x4a3a32, high: 0x8f7d6c, seed: 7, ice: 0.3, air: 0.35 },
  d: { low: 0x3a2c26, high: 0x6e5646, seed: 19 },
};
EXHIBITS.proxima = {
  note: "proximaNote",
  pixelRatio: 1,
  label: () => `Proxima Centauri · ${fmt(PROXIMA.ly, 2)} ${UI[lang].lightYears}`,
  place: () => nearStar(PROXIMA, 0.5),
  build(point, eye) {
    const host = stars.find((s) => s.hostname === "Proxima Cen");
    const planets = host.planets.filter((p) => p.pl_orbper && p.pl_orbsmax).sort((a, b) => b.pl_orbper - a.pl_orbper); // b first
    const outerA = planets[0].pl_orbsmax;
    const orbitOf = (p) => 6 * (p.pl_orbsmax / outerA) ** 0.6;
    const earthInStar = 1 / (host.st_rad * 109.1);
    const group = new THREE.Group();
    const star = starSurface({ hot: 0xffb070, mid: 0xf2601e, cool: 0x7a1c08, cells: 4.5, spots: 0.1 });
    const glow = corona(2.7, 1, 0xff6a2a, 0x701008);
    const halo = starGlow(0xff7a40, 1);
    const shells = [0xfff2dc, 0xff7a30, 0x9a50ff].map((c) => flareShell(c)); // white light, hot gas, ultraviolet
    const plasma = flarePlasma(IS_MOBILE ? 2200 : 7000);
    const flash = starGlow(0xffe8c0, 1);
    const plane = new THREE.Group();
    const bodies = planets.map((p) => {
      const letter = p.pl_name.slice(-1);
      const body = rockyPlanet({ ...PROXIMA_LOOKS[letter], light: 0xff8a5a });
      body.scale.setScalar(p.pl_rade * earthInStar * 8);
      const orbit = orbitLine(orbitOf(p), 0xff9a70);
      plane.add(body, orbit);
      return { body, orbit, name: labelSprite(`Proxima ${letter}`), r: orbitOf(p), period: p.pl_orbper, phase: letter === "b" ? -1.3 : 1.2 };
    });
    plane.rotation.set(0.3, 0, -0.1);
    group.add(star, glow, halo, ...shells, plasma, flash, plane);
    group.position.copy(point);
    const unit = modelUnit(point, eye, 6.6, 24);
    group.scale.setScalar(unit);
    group.lookAt(eye);
    for (const layer of halo.children) layer.material.uniforms.uSize.value *= unit * 7;
    // the flare breaks out on the side towards the camera, a little up and to the left
    star.material.uniforms.uFlareDir.value.set(-0.45, 0.4, 0.8).normalize();
    plasma.material.uniforms.uDir.value.copy(star.material.uniforms.uFlareDir.value);
    flash.position.copy(star.material.uniforms.uFlareDir.value).multiplyScalar(1.05);
    group.userData = { star, glow, halo, shells, plasma, flash, unit, bodies, bPeriod: planets[0].pl_orbper, extraMarks: bodies.map((b) => b.name) };
    return group;
  },
  step(model, t, now) {
    const { star, glow, halo, shells, plasma, flash, unit, bodies, bPeriod } = model.userData;
    star.material.uniforms.uTime.value = now;
    glow.material.uniforms.uTime.value = now;
    // the flare: 0 to 0.6 s the patch flares up, then it fades over 3 s; the wave runs out to past the outer orbit in 5 s
    const f = REDUCED_MOTION ? 99 : (t + PROXIMA_FLARE - 3) % PROXIMA_FLARE;
    const flare = Math.min(1, f / 0.6) * (1 - THREE.MathUtils.smoothstep(f, 0.6, 3.6));
    star.material.uniforms.uFlare.value = flare;
    const wave = THREE.MathUtils.smoothstep(f, 0.3, 5.3);
    for (const [i, shell] of shells.entries()) {
      const w = THREE.MathUtils.smoothstep(f, 0.3 + i * 0.55, 5.3 + i * 0.7); // the three waves follow each other
      shell.material.uniforms.uTime.value = now + i * 7;
      shell.scale.setScalar(1 + w * (14 - i * 2));
      shell.material.uniforms.uOn.value = w > 0 && w < 1 ? Math.sin(Math.PI * Math.min(1, w * 1.15)) * (2.6 - i * 0.6) : 0;
      shell.visible = shell.material.uniforms.uOn.value > 0.01;
    }
    plasma.material.uniforms.uAge.value = f;
    plasma.material.uniforms.uPix.value = renderer.domElement.height;
    for (const [i, layer] of flash.children.entries()) {
      layer.material.uniforms.uSize.value = unit * (i ? 9 : 3.5) * (0.4 + flare);
      layer.material.uniforms.uOpacity.value = flare * (i ? 0.45 : 1);
    }
    for (const [i, layer] of halo.children.entries()) layer.material.uniforms.uOpacity.value = (i === 0 ? 0.55 : 0.2) * (1 + flare * 0.8);
    setEye(glow);
    const starWorld = star.getWorldPosition(trappistTmp);
    const orbitsOn = THREE.MathUtils.smoothstep(t, 0.5, 3);
    for (const b of bodies) {
      const a = b.phase + (now / (PROXIMA_YEAR * (b.period / bPeriod))) * 2 * Math.PI;
      b.body.position.set(Math.cos(a) * b.r, 0, -Math.sin(a) * b.r);
      b.body.getWorldPosition(b.name.position);
      b.body.material.uniforms.uStar.value.copy(starWorld);
      // when the wave passes the planet, it is lit brighter and whiter for a moment
      const hit = f < 6 ? Math.exp(-(((1 + wave * 14 - b.r) / 1.2) ** 2)) : 0;
      b.body.material.uniforms.uLight.value.setRGB(1, 0.54 + 0.4 * hit, 0.35 + 0.55 * hit).multiplyScalar(1 + 1.5 * hit);
      b.orbit.material.opacity = 0.22 * orbitsOn;
    }
  },
};

// A burst of a flare: hot gas thrown out from the star in a cone round uDir, in threads, white at first, then orange and violet.
function flarePlasma(count) {
  const random = seededRandom(91);
  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) data.set([random(), random(), random(), random()], i * 4);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(data, 4));
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { uAge: { value: 99 }, uDir: { value: new THREE.Vector3(1, 0, 0) }, uPix: { value: 800 }, uReach: { value: 12 } },
      vertexShader: `
        attribute vec4 aSeed;
        uniform float uAge, uPix, uReach;
        uniform vec3 uDir;
        varying float vLife;
        varying float vHeat;
        void main() {
          vec3 side = normalize(cross(uDir, vec3(0.13, 0.97, 0.2)));
          vec3 up = cross(side, uDir);
          float thread = floor(aSeed.x * 14.0);
          float a = thread * 2.3999 + aSeed.y * 0.25;
          float spread = 0.08 + 0.6 * fract(thread * 0.618) + 0.06 * aSeed.z;
          vec3 dir = normalize(uDir + (side * cos(a) + up * sin(a)) * spread);
          float delay = aSeed.w * 1.3;
          float life = clamp((uAge - 0.25 - delay) / (3.6 + aSeed.z), 0.0, 1.0);
          float far = 1.0 + (1.0 - pow(1.0 - life, 2.0)) * uReach * (0.55 + 0.45 * aSeed.y);
          vec3 curl = (side * sin(far * 1.3 + thread) + up * cos(far * 1.1 + thread)) * 0.12 * (far - 1.0) * 0.5;
          vec4 mv = modelViewMatrix * vec4(dir * far + curl, 1.0);
          gl_Position = projectionMatrix * mv;
          float unit = length(modelMatrix[0].xyz);
          gl_PointSize = clamp((0.035 + 0.07 * aSeed.z * aSeed.z) * unit * uPix * 0.5 * projectionMatrix[1][1] / -mv.z, 1.0, 7.0);
          vLife = life;
          vHeat = aSeed.y;
        }`,
      fragmentShader: `
        varying float vLife;
        varying float vHeat;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0 || vLife <= 0.0 || vLife >= 1.0) discard;
          vec3 c = mix(vec3(1.0, 0.97, 0.85), vec3(1.0, 0.45, 0.12), smoothstep(0.0, 0.35, vLife));
          c = mix(c, vec3(0.6, 0.25, 0.95), smoothstep(0.45, 0.95, vLife) * (0.4 + 0.6 * vHeat));
          gl_FragColor = vec4(c * (1.0 - d) * (1.0 - vLife) * 0.75, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  points.frustumCulled = false; // the shader places the points
  return points;
}

// ---- Where water could be on Proxima b, close up (stage 2 of "proxima-cen-b", "view:proximawater"). Nobody has seen water there. ESO
// (eso1629): it cannot be ruled out, and only in the sunniest regions: on the side facing the star (if the planet always turns the same
// face to it) or in a belt round the equator (if it turns three times in two years). Both are shown in turn, 11 s each. The land, the ice
// and the colours are made up; the caption says all that.
const WATER_WORLD_FRAGMENT = `
  uniform float uTime, uMode, uFill, uHit;
  uniform vec3 uStar;
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  ${NOISE_GLSL}
  void main() {
    vec3 s = normalize(vLocal);
    vec3 n = normalize(vNormalW);
    vec3 L = normalize(uStar - vWorld);
    float sun = dot(n, L);
    float rough = 0.55 * noise(s * 3.0) + 0.3 * noise(s * 7.0 + 3.0) + 0.15 * noise(s * 17.0 + 7.0);
    // how much a place is in the water: round the point under the star, or in a belt round the equator
    float eye = smoothstep(0.42, 0.62, sun + (rough - 0.5) * 0.5);
    float belt = 1.0 - smoothstep(0.24, 0.4, abs(s.y) + (rough - 0.5) * 0.35);
    float zone = mix(eye, belt, uMode) * uFill;
    float water = smoothstep(0.35, 0.65, zone);
    float shore = smoothstep(0.12, 0.45, zone) * (1.0 - smoothstep(0.55, 0.88, zone));
    vec3 rock = mix(vec3(0.2, 0.1, 0.07), vec3(0.55, 0.36, 0.22), rough);
    float cold = mix(1.0 - smoothstep(-0.15, 0.3, sun), smoothstep(0.42, 0.7, abs(s.y)), uMode);
    vec3 ice = mix(vec3(0.62, 0.74, 0.9), vec3(0.95, 0.97, 1.0), noise(s * 26.0));
    vec3 ground = mix(rock, ice, smoothstep(0.35, 0.75, cold + (rough - 0.5) * 0.6) * uFill);
    float wave = noise(s * 24.0 + vec3(uTime * 0.35, 0.0, uTime * 0.22));
    vec3 sea = mix(vec3(0.0, 0.1, 0.35), vec3(0.02, 0.45, 0.85), wave) + vec3(0.25, 0.7, 0.9) * pow(wave, 7.0);
    vec3 col = mix(ground, sea, water);
    // a soft edge between day and night and the disc a little darker towards its edge, as in photos from space
    float light = mix(smoothstep(-0.06, 0.35, sun) * 0.25, pow(max(sun, 0.0), 0.9), smoothstep(0.0, 0.3, sun));
    vec3 lit = col * (0.16 + 1.15 * light) * mix(vec3(1.0, 0.82, 0.7), vec3(1.0), water) * mix(0.8, 1.0, pow(max(dot(n, normalize(cameraPosition - vWorld)), 0.0), 0.35));
    vec3 h = normalize(L + normalize(cameraPosition - vWorld));
    lit += vec3(1.0, 0.75, 0.55) * pow(max(dot(n, h), 0.0), 60.0) * water * 1.2;   // the star glints on the water
    lit += vec3(0.25, 0.95, 1.0) * shore * 0.75;                                    // the glowing coast marks where the water is
    float rim = pow(1.0 - max(dot(n, normalize(cameraPosition - vWorld)), 0.0), 3.0);
    lit += mix(vec3(0.5, 0.35, 0.8), vec3(0.8, 0.45, 1.0), uHit) * rim * (0.35 + 1.6 * uHit);
    gl_FragColor = vec4(lit, 1.0);
    #include <colorspace_fragment>
  }`;
const WATER_TEXT = {
  en: ["water could be here: side facing the star", "water could be here: belt round the equator", "possible water", "ice", "bare rock"],
  de: ["Hier könnte Wasser sein: die Tagseite", "Hier könnte Wasser sein: Gürtel am Äquator", "mögliches Wasser", "Eis", "nackter Fels"],
  ja: ["水があるかもしれない場所：昼の側", "水があるかもしれない場所：赤道の帯", "水の可能性", "氷", "むき出しの岩"],
  bg: ["Тук може да има вода: дневната страна", "Тук може да има вода: пояс на екватора", "възможна вода", "лед", "гола скала"],
};
EXHIBITS.proximawater = {
  note: "proximaWaterNote",
  label: () => "Proxima b",
  place: () => nearStar(PROXIMA, 0.5),
  build(point, eye) {
    const tx = WATER_TEXT[lang] ?? WATER_TEXT.en;
    const group = new THREE.Group();
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(1, 96, 72),
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uMode: { value: 0 }, uFill: { value: 0 }, uHit: { value: 0 }, uStar: { value: new THREE.Vector3() } },
        vertexShader: ROCKY_VERTEX,
        fragmentShader: WATER_WORLD_FRAGMENT,
      })
    );
    planet.scale.setScalar(3);
    // the star to the left and in front, so most of the day side is seen
    const sunAt = new THREE.Group();
    sunAt.position.set(-8, 5.5, 3);
    // the star is really about 16 times as wide as the planet and far away; here it is drawn big, but not to that scale
    sunAt.scale.setScalar(2.7);
    const star = starSurface({ hot: 0xffb070, mid: 0xf2601e, cool: 0x7a1c08, cells: 4.5, spots: 0.1 });
    const glow = corona(2.7, 1, 0xff6a2a, 0x701008);
    const plasma = flarePlasma(IS_MOBILE ? 1600 : 5000);
    plasma.material.uniforms.uDir.value.copy(sunAt.position).negate().normalize();
    sunAt.add(star, glow, plasma);
    star.material.uniforms.uFlareDir.value.copy(plasma.material.uniforms.uDir.value);
    const names = [labelSprite(tx[0], 512), labelSprite(tx[1], 512)];
    group.add(planet, sunAt);
    group.position.copy(point);
    const unit = modelUnit(point, eye, 6.5, 24);
    group.scale.setScalar(unit);
    group.lookAt(eye);
    group.userData = { at: point.clone(), unit };
    const legend = [["#1fa6e8", tx[2]], ["#dfe9f8", tx[3]], ["#8a5a38", tx[4]]];
    Object.assign(group.userData, { planet, sunAt, star, glow, plasma, names, extraMarks: names, legend });
    return group;
  },
  step(model, t, now) {
    const { planet, star, glow, plasma, names } = model.userData;
    const S = THREE.MathUtils.smoothstep;
    star.material.uniforms.uTime.value = now;
    glow.material.uniforms.uTime.value = now;
    setEye(glow);
    const u = planet.material.uniforms;
    u.uTime.value = now;
    star.getWorldPosition(u.uStar.value);
    // 11 s each: the water fills in, stays, drains, and the other possibility comes
    const cycle = REDUCED_MOTION ? 5 : Math.max(0, t - 1) % 22;
    const mode = cycle < 11 ? 0 : 1;
    const x = cycle % 11;
    u.uMode.value = mode;
    u.uFill.value = REDUCED_MOTION ? 1 : S(x, 0, 2.8) * (1 - S(x, 9.8, 11));
    const { at, unit } = model.userData;
    for (const [i, name] of names.entries()) {
      name.visible = i === mode && u.uFill.value > 0.5;
      name.position.setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar(-unit * 4.9).add(at); // below the planet on the screen
    }
    const f = REDUCED_MOTION ? 99 : (t + 5) % 9; // a flare every 9 s: it reaches the planet after about 2 s
    plasma.material.uniforms.uAge.value = f;
    plasma.material.uniforms.uPix.value = renderer.domElement.height;
    star.material.uniforms.uFlare.value = Math.min(1, f / 0.4) * (1 - S(f, 0.6, 3));
    u.uHit.value = Math.exp(-(((f - 2.4) / 0.8) ** 2));
  },
};

// ---- Europa (the discovery "europa-ocean", "view:europa")
// Beside Jupiter on the map, away from the Sun, so that Jupiter (the real one of the map) hangs behind it. Europa, much enlarged, lit by the
// Sun, with its real map (textures/europa.jpg, grey) coloured after the NASA pictures: light blue and brown, with reddish brown lines (NASA).
// An eighth of it is cut away and shows the inside: the shell of ice, the ocean of salt water under it (strong evidence, NASA), slowly moving,
// and the rock inside. The layers are a picture, not measurements; the size beside Jupiter is far too big (Europa is the fourth largest moon of
// Jupiter, NASA). The caption says all that.
const EUROPA_SURFACE_FRAGMENT = `
  uniform sampler2D uMap;
  uniform vec3 uSun;
  uniform float uTime;
  uniform vec3 uWindow;   // the direction (in the space of the moon) where the ice turns to glass
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  ${NOISE_GLSL}
  // the water under the ice: dark depth, slow currents, and a moving net of light as on the floor of a pool
  float net(vec3 p) {
    vec3 w = vec3(noise(p + uTime * 0.17), noise(p + 5.2 - uTime * 0.13), noise(p + 9.1 + uTime * 0.11));
    return pow(1.0 - abs(2.0 * noise(p + w * 1.8) - 1.0), 6.0);
  }
  vec3 sea(vec3 p) {
    // seen a little deeper with every layer: they slide against each other as the eye moves
    vec3 into = normalize(vWorld - cameraPosition);
    vec3 deep = p + into * 0.07, deeper = p + into * 0.18;
    float cur = noise(deeper * 4.0 + vec3(uTime * 0.06, 0.0, 0.0)) * 0.65 + noise(deep * 9.0 - vec3(0.0, uTime * 0.09, 0.0)) * 0.35;
    vec3 col = mix(vec3(0.0, 0.025, 0.11), vec3(0.0, 0.3, 0.52), smoothstep(0.3, 0.75, cur));
    col += vec3(0.05, 0.45, 0.62) * net(deeper * 9.0) * 0.45;
    col += vec3(0.35, 0.9, 1.0) * net(deep * 13.0) * 0.55;
    col += vec3(0.8, 1.0, 1.0) * pow(net(p * 19.0), 2.0) * 0.35;
    col += vec3(0.7, 0.95, 1.0) * step(0.93, noise(deep * 90.0 + uTime * 0.5)) * 0.5;
    return col;
  }
  void main() {
    vec3 s = normalize(vLocal);
    vec2 uv = vec2(atan(s.z, -s.x) / 6.2831853 + 0.5, asin(clamp(s.y, -1.0, 1.0)) / 3.1415927 + 0.5);
    // the real map is a mosaic of pictures of very different sharpness, with square patches and a hole at the south pole. It is read a
    // little blurred, so the patches do not stand out, and fine cracks of our own are laid over everything alike
    float g = mix(texture2D(uMap, uv, 1.6).r, texture2D(uMap, uv, 3.2).r, 0.35);
    float broad = texture2D(uMap, uv, 5.5).r;
    g = clamp(0.58 + (g - broad) * 1.25 + (broad - 0.58) * 0.6, 0.0, 1.0);
    vec3 bend = vec3(noise(s * 5.0), noise(s * 5.0 + 4.0), noise(s * 5.0 + 8.0)) - 0.5;
    float fine = 1.0 - smoothstep(0.0, 0.022, abs(noise(s * 17.0 + bend * 5.0) - 0.5));
    float finer = 1.0 - smoothstep(0.0, 0.03, abs(noise(s * 43.0 + bend * 9.0) - 0.5));
    g -= fine * 0.13 + finer * 0.07;
    g = mix(g, 0.62 + (noise(s * 30.0) - 0.5) * 0.12 - fine * 0.16, smoothstep(0.88, 0.96, abs(s.y)));
    float gx = clamp(texture2D(uMap, uv + vec2(0.001, 0.0), 2.5).r - texture2D(uMap, uv, 2.5).r, -0.08, 0.08);
    float gy = clamp(texture2D(uMap, uv + vec2(0.0, 0.002), 2.5).r - texture2D(uMap, uv, 2.5).r, -0.08, 0.08);
    vec3 col = mix(vec3(0.42, 0.24, 0.14), vec3(0.86, 0.9, 0.95), smoothstep(0.3, 0.72, g)); // the lines reddish brown, the ice light
    col = mix(col, vec3(0.72, 0.8, 0.9), 0.25 * smoothstep(0.55, 0.9, g));                // a touch of blue on the brightest ice
    vec3 n = normalize(vNormalW);
    vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), n) + 1e-5);
    vec3 north = cross(n, east);
    n = normalize(n - (east * gx + north * gy) * 2.2);
    // lit like a spacecraft photo: a soft edge between day and night, the disc a little darker towards its edge
    float cs = dot(n, normalize(uSun - vWorld));
    float diff = mix(smoothstep(-0.06, 0.35, cs) * 0.25, pow(max(cs, 0.0), 0.9), smoothstep(0.0, 0.3, cs));
    float mu = clamp(dot(normalize(vNormalW), normalize(cameraPosition - vWorld)), 0.0, 1.0);
    vec3 lit = col * (diff * 1.25 + 0.04) * mix(0.78, 1.0, pow(mu, 0.35));
    // the window: it opens and closes slowly, with a ragged, glowing rim; round it the cracks of the ice shimmer blue
    float open = 0.5 - 0.5 * cos(uTime * 0.35);
    float radius = 0.38 + 0.62 * open;
    float angle = acos(clamp(dot(s, normalize(uWindow)), -1.0, 1.0)) + (noise(s * 9.0) - 0.5) * 0.22;
    float inside = 1.0 - smoothstep(radius - 0.05, radius, angle);
    lit = mix(lit, sea(s) + lit * 0.12, inside * 0.94);
    lit += vec3(0.55, 0.9, 1.0) * exp(-pow((angle - radius) / 0.025, 2.0)) * 0.9;
    float crack = 1.0 - smoothstep(0.36, 0.55, g);
    float wave = 0.5 + 0.5 * sin(angle * 14.0 - uTime * 2.2);
    lit += vec3(0.1, 0.6, 0.95) * crack * wave * (1.0 - inside) * (1.0 - smoothstep(radius, radius + 0.9, angle)) * 0.75;
    gl_FragColor = vec4(lit, 1.0);
  }`;
// A round look into the ocean (an artist's picture): on top the underside of the ice with its ridges, below it the dark water with slow
// currents and drifting flecks, at the bottom the rocky floor with a possible warm vent from which bubbles rise. None of it has been seen.
const EUROPA_DIVE_FRAGMENT = `
  uniform float uTime, uOn;
  varying vec2 vUv;
  ${NOISE_GLSL}
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float t = uTime;
    vec3 col = mix(vec3(0.0, 0.03, 0.09), vec3(0.02, 0.27, 0.45), smoothstep(-0.8, 0.85, p.y));
    float cur = noise(vec3(p.x * 2.5 - t * 0.2 + noise(vec3(p * 3.0, t * 0.1)) * 1.5, p.y * 6.0, t * 0.05));
    col += vec3(0.02, 0.22, 0.3) * smoothstep(0.5, 0.85, cur);
    // faint shafts of glow under thin ice
    float shaft = noise(vec3(p.x * 7.0 + p.y * 1.6, t * 0.25, 2.0));
    col += vec3(0.15, 0.48, 0.6) * pow(shaft, 3.0) * smoothstep(-0.4, 0.8, p.y) * 0.5;
    // nets of light dancing under the ice
    vec2 w2 = vec2(noise(vec3(p * 4.0, t * 0.2)), noise(vec3(p * 4.0 + 7.0, t * 0.17)));
    float caustic = pow(1.0 - abs(2.0 * noise(vec3(p.x * 7.0 + w2.x * 2.0, p.y * 11.0 + w2.y * 2.0, t * 0.25)) - 1.0), 7.0);
    col += vec3(0.3, 0.8, 0.95) * caustic * smoothstep(-0.2, 0.55, p.y) * 0.42;
    // flecks drifting
    for (int i = 0; i < 2; i++) {
      float k = 14.0 + 11.0 * float(i);
      vec2 q = p * k + vec2(t * (0.5 + 0.3 * float(i)), sin(t * 0.3) * 0.5);
      vec2 c = floor(q);
      float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);
      col += vec3(0.6, 0.9, 1.0) * smoothstep(0.16, 0.0, length(fract(q) - 0.5)) * step(0.86, h) * 0.55;
    }
    // the vent: a warm glow, a rising plume and bubbles
    float floorY = -0.62 + 0.17 * noise(vec3(p.x * 4.0, 1.0, 0.0)) + 0.05 * noise(vec3(p.x * 13.0, 3.0, 0.0)) + 0.2 * exp(-pow((p.x + 0.15) / 0.1, 2.0));
    float above = p.y - floorY;
    float bend = p.x + 0.15 + (noise(vec3(p.y * 4.0 - t * 1.1, 0.0, t * 0.2)) - 0.5) * 0.35 * clamp(above, 0.0, 1.0);
    float plume = exp(-pow(bend / (0.04 + 0.16 * clamp(above, 0.0, 1.0)), 2.0)) * step(0.0, above) * (1.0 - smoothstep(0.1, 1.0, above));
    float puff = noise(vec3(p.x * 9.0, p.y * 9.0 - t * 2.2, t * 0.3));
    col = mix(col, vec3(0.16, 0.12, 0.12) + vec3(0.9, 0.45, 0.15) * exp(-above * 7.0), plume * smoothstep(0.2, 0.7, puff));
    for (int i = 0; i < 14; i++) {
      float f = float(i);
      float up = fract(t * (0.07 + 0.004 * f) + f * 0.37);
      vec2 b = vec2(-0.15 + sin(t * 1.3 + f * 2.1) * 0.11 * up + (fract(f * 0.618) - 0.5) * 0.12, -0.4 + up * 1.2);
      float rad = 0.011 + 0.014 * fract(f * 0.317);
      float d = length(p - b);
      col += vec3(0.7, 0.95, 1.0) * (smoothstep(0.006, 0.0, abs(d - rad)) + smoothstep(rad * 0.4, 0.0, length(p - b - vec2(-rad, rad) * 0.4))) * (1.0 - up) * 0.9;
    }
    if (above < 0.0) {
      float rock = noise(vec3(p * 14.0, 4.0));
      col = mix(vec3(0.03, 0.025, 0.03), vec3(0.18, 0.13, 0.11), rock) + vec3(1.0, 0.4, 0.1) * exp(-length(p - vec2(-0.15, floorY)) * 7.0) * (0.8 + 0.2 * sin(t * 3.0));
    }
    // the ice above: thick, pale, with hanging ridges and a bright underside
    float ice = 0.6 - 0.2 * noise(vec3(p.x * 3.5, 7.0, 0.0)) - 0.07 * noise(vec3(p.x * 11.0, 2.0, 0.0)) + 0.015 * sin(t * 0.5);
    if (p.y > ice) col = mix(vec3(0.45, 0.68, 0.82), vec3(0.92, 0.97, 1.0), noise(vec3(p.x * 8.0, p.y * 22.0, 0.0)) * 0.6 + (p.y - ice));
    col += vec3(0.5, 0.9, 1.0) * exp(-abs(p.y - ice) * 28.0) * 0.6;
    // graded like a photograph under water: a little less neon, more contrast, the corners darker (the artist's picture itself is unchanged)
    col = mix(vec3(dot(col, vec3(0.3, 0.55, 0.15))), col, 0.88);
    col = max((col - 0.4) * 1.12 + 0.4, 0.0);
    col *= 1.0 - 0.55 * smoothstep(0.65, 1.0, r);
    col = mix(col, vec3(0.6, 0.86, 0.95), smoothstep(0.955, 0.975, r));
    gl_FragColor = vec4(col, uOn);
  }`;
function europaModel(sunWorld) {
  const moon = new THREE.Group();
  const surface = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: { uMap: { value: textureLoader.load("textures/europa.jpg") }, uSun: { value: sunWorld.clone() }, uTime: { value: 0 }, uWindow: { value: new THREE.Vector3(1, 0, 0) } },
      vertexShader: ROCKY_VERTEX,
      fragmentShader: EUROPA_SURFACE_FRAGMENT,
    })
  );
  moon.add(surface);
  moon.userData = { surface };
  return moon;
}
EXHIBITS.europa = {
  note: "europaNote",
  hideSolar: true, // our own Jupiter stands behind it; the moons and orbits of the map would get in the way
  label: () => "Europa",
  // Europa and Jupiter in their real proportion of size: Europa's radius (1,560.8 km, JPL, moons.js) against Jupiter's (10.97 radii of the
  // Earth in the map, the Earth 6,371 km). The distance between them is shortened (really about 9.6 radii of Jupiter): about 3.9 here.
  place() {
    const body = solar.bodies.find((b) => b.name === "Jupiter");
    const jupiter = body.mesh.getWorldPosition(new THREE.Vector3());
    const sun = solar.group.getWorldPosition(new THREE.Vector3());
    const r = body.mesh.geometry.parameters.radius * body.mesh.scale.x;
    const europaKm = MOONS.Jupiter.find((m) => m.id === "Europa").radiusKm;
    const rE = (r * (europaKm / 6371)) / body.radiusEarths;
    const out = jupiter.clone().sub(sun).normalize(); // away from the Sun
    const side = out.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const up = side.clone().cross(out).normalize();
    // Europa between Jupiter and the Sun, a little to the side; the camera close to it, on the Sun's side: Jupiter fills the background
    const point = jupiter.clone().addScaledVector(side, r * 1.6).addScaledVector(out, -r * 3.5);
    const eye = point.clone().addScaledVector(out, -rE * 5.6).addScaledVector(side, rE * 1.4).addScaledVector(up, rE * 1.3);
    this.at = { jupiter, r, rE, sun };
    return { point, eye };
  },
  build(point, eye) {
    const { jupiter, r, rE, sun } = this.at;
    const group = new THREE.Group();
    const holder = new THREE.Group();
    const moon = europaModel(sun);
    holder.add(moon);
    holder.position.copy(point);
    holder.scale.setScalar(rE);
    holder.lookAt(eye);
    // the window in the ice towards the camera, a little from above and from the side
    holder.updateMatrixWorld();
    const towardsEye = holder.worldToLocal(eye.clone()).normalize();
    moon.userData.surface.material.uniforms.uWindow.value.copy(towardsEye).add(new THREE.Vector3(0.35, 0.1, 0)).normalize();
    // the look into the ocean: beside the moon, on an upright phone below it, joined to it by a thin line
    const view = point.clone().sub(eye).normalize();
    const right = view.clone().cross(camera.up).normalize();
    const up = right.clone().cross(view).normalize();
    const narrow = camera.aspect < 0.9;
    const size = rE * (narrow ? 0.78 : 1.05);
    const dive = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uOn: { value: 0 } }, transparent: true, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: EUROPA_DIVE_FRAGMENT })
    );
    dive.position.copy(point).addScaledVector(right, narrow ? rE * 0.55 : rE * 2.35).addScaledVector(up, narrow ? rE * 1.95 : -rE * 0.35);
    dive.scale.setScalar(size);
    dive.up.copy(up);
    dive.lookAt(eye);
    const from = point.clone().addScaledVector(view, -rE).addScaledVector(narrow ? up : right, narrow ? rE * 0.45 : rE * 0.4);
    const to = dive.position.clone().addScaledVector(narrow ? up : right, -size);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), new THREE.LineBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0.8 }));
    const diveLabel = labelSprite(({ de: "Ozean unter dem Eis", ja: "氷の下の海", bg: "Океанът под леда" })[lang] ?? "The ocean under the ice", 384);
    diveLabel.position.copy(dive.position).addScaledVector(up, -size);
    diveLabel.center.set(0.5, 1.3);
    // Jupiter behind it, with its real map, its stirring clouds and the Great Red Spot turning (as in "view:redspot")
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(1, 128, 96),
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: textureLoader.load("textures/jupiter.jpg") },
          uSun: { value: sun },
          uTime: { value: 0 },
          uSpot: { value: new THREE.Vector4(RED_SPOT.u, RED_SPOT.v, RED_SPOT.a, RED_SPOT.b) },
        },
        vertexShader: ROCKY_VERTEX,
        fragmentShader: JUPITER_FRAGMENT,
      })
    );
    planet.position.copy(jupiter);
    planet.scale.setScalar(r);
    planet.rotation.y = 2.2;
    const halo = atmosphereHalo(0xcfe0ff, 0.45);
    halo.visible = false; // the edge of Jupiter is drawn by its own light (JUPITER_FRAGMENT)
    halo.position.copy(jupiter);
    halo.scale.setScalar(r * 1.035);
    halo.material.uniforms.uSun.value.copy(sun);
    group.add(holder, planet, halo, dive, line);
    group.userData = { moon, planet, dive, line, diveLabel, near: rE * 0.1, extraMarks: [diveLabel], labelCenter: narrow ? 9 : undefined };
    return group;
  },
  step(model, t, now) {
    const arrived = !flight && t > 1.5; // not on the way there, nor on the way on to Europa Clipper
    for (const o of [model.userData.dive, model.userData.line, model.userData.diveLabel]) o.visible = arrived;
    if (!arrived) model.userData.since = null;
    else model.userData.since ??= now;
    const come = arrived ? (REDUCED_MOTION ? 1 : THREE.MathUtils.smoothstep(now - model.userData.since, 0, 3.5)) : 0;
    model.userData.dive.material.uniforms.uOn.value = come;
    model.userData.line.material.opacity = 0.8 * come;
    model.userData.diveLabel.material.opacity = come;
    const time = REDUCED_MOTION ? 4 : now;
    model.userData.moon.userData.surface.material.uniforms.uTime.value = time;
    model.userData.dive.material.uniforms.uTime.value = time;
    model.userData.planet.material.uniforms.uTime.value = now;
  },
};

// Europa Clipper as a model, in metres, after the NASA description: the body a cylinder about 3 m long and 1.5 m wide with the box of the
// electronics on it, the dish about 3 m wide, two wings of solar cells each about 14.2 m long and 4.1 m high (together about 30 m), thin
// antennas of the radar on the wings and the magnetometer on a long boom. The parts are simplified, the details made up.
// what the probe at Europa mirrors: black sky, the Sun, the broad tan face of Jupiter and the bright ice below
let clipperSky;
function clipperEnv() {
  if (clipperSky) return clipperSky;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#04060c";
  g.fillRect(0, 0, 512, 256);
  const glow = (x, y, r, inner, outer) => {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.6, outer);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 256);
  };
  glow(130, 100, 120, "rgba(240, 214, 175, 1)", "rgba(180, 130, 90, 0.8)"); // Jupiter
  glow(380, 220, 170, "rgba(225, 238, 255, 1)", "rgba(120, 150, 200, 0.7)"); // the ice of Europa
  glow(300, 80, 36, "rgba(255, 255, 255, 1)", "rgba(255, 235, 200, 0.9)"); // the Sun
  const sky = new THREE.CanvasTexture(c);
  sky.colorSpace = THREE.SRGBColorSpace;
  sky.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  clipperSky = pmrem.fromEquirectangular(sky).texture;
  pmrem.dispose();
  return clipperSky;
}
function europaClipperModel() {
  const looks = probeMaterials();
  const { foil, cells } = looks;
  const env = clipperEnv();
  const mirrored = (m) => Object.assign(m.clone(), { envMap: env });
  const [alu, white, dark, gold] = [looks.alu, looks.white, looks.dark, looks.gold].map(mirrored);
  // the gold blankets: the crinkled foil as colour and as relief, so every facet catches the light on its own
  const blanket = foil.clone();
  const crinkle = foil.map.clone();
  crinkle.repeat.set(3, 2);
  crinkle.needsUpdate = true;
  Object.assign(blanket, { envMap: env, map: crinkle, bumpMap: crinkle, bumpScale: 4, metalness: 0.8, roughness: 0.3 });
  const panelMap = cells.map.clone();
  panelMap.repeat.set(0.25, 1);
  panelMap.needsUpdate = true;
  const glass = new THREE.MeshPhysicalMaterial({ map: panelMap, metalness: 0.45, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env, envMapIntensity: 2.2, emissive: 0x050a1c });
  const lens = new THREE.MeshPhysicalMaterial({ color: 0x0a1426, metalness: 0.9, roughness: 0.05, clearcoat: 1, envMap: env, envMapIntensity: 3 });
  const model = new THREE.Group();
  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    model.add(mesh);
    return mesh;
  };
  const rod = (a, b, r, material = alu) => {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const mesh = add(new THREE.CylinderGeometry(r, r, from.distanceTo(to), 6), material);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
    return mesh;
  };
  // the propulsion cylinder in its blankets, with bright rings and seams
  add(new THREE.CylinderGeometry(0.75, 0.75, 3, 40), blanket);
  for (const y of [-1.5, -0.55, 0.45, 1.5]) add(new THREE.TorusGeometry(0.76, 0.035, 8, 48), alu, 0, y, 0).rotation.x = Math.PI / 2;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    rod([Math.cos(a) * 0.77, -1.5, Math.sin(a) * 0.77], [Math.cos(a) * 0.77, 1.5, Math.sin(a) * 0.77], 0.018);
  }
  // the vault for the electronics, the instrument deck on it with telescopes whose glass mirrors the Sun
  add(new THREE.BoxGeometry(1.5, 1.0, 1.5), alu, 0, 2.05, 0);
  for (const f of [-1, 1]) {
    add(new THREE.BoxGeometry(1.3, 0.82, 0.04), blanket, 0, 2.05, f * 0.77);
    add(new THREE.BoxGeometry(0.04, 0.82, 1.3), white, f * 0.77, 2.05, 0); // radiators
    for (let l = 0; l < 6; l++) add(new THREE.BoxGeometry(0.015, 0.02, 1.3), dark, f * 0.8, 1.7 + l * 0.14, 0);
  }
  add(new THREE.BoxGeometry(1.8, 0.08, 1.8), dark, 0, 2.6, 0);
  for (const [x, z, r, h] of [[-0.55, 0.5, 0.2, 0.55], [0.05, 0.55, 0.13, 0.4], [0.55, 0.4, 0.17, 0.3], [0.5, -0.45, 0.24, 0.45]]) {
    add(new THREE.CylinderGeometry(r, r * 1.1, h, 20), blanket, x, 2.64 + h / 2, z);
    add(new THREE.TorusGeometry(r * 0.85, 0.025, 8, 24), alu, x, 2.64 + h, z).rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(r * 0.8, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), lens, x, 2.64 + h, z).scale.y = 0.35;
  }
  for (const x of [-0.5, -0.15]) add(new THREE.CylinderGeometry(0.06, 0.11, 0.35, 12), dark, x, 2.85, -0.6).rotation.x = -0.5; // star trackers
  // below: the ring and the sixteen thrusters on four arms
  add(new THREE.CylinderGeometry(0.92, 0.82, 0.2, 40), dark, 0, -1.62, 0);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const c = Math.cos(a);
    const s0 = Math.sin(a);
    rod([c * 0.7, -1.5, s0 * 0.7], [c * 1.35, -1.75, s0 * 1.35], 0.045);
    for (const d of [-0.13, 0.13]) for (const e of [-0.13, 0.13]) add(new THREE.CylinderGeometry(0.04, 0.09, 0.2, 12, 1, true), gold, c * 1.35 - s0 * d, -1.85, s0 * 1.35 + c * d + e * 0.5);
    add(new THREE.SphereGeometry(0.3, 20, 14), blanket, c * 0.45, -1.95, s0 * 0.45); // tank ends
  }
  // the dish (3 m), held at the side, looking forward: a paraboloid with a rim, ribs behind it and the feed on three legs
  const profile = [];
  for (let k = 0; k <= 20; k++) {
    const r = (k / 20) * 1.5;
    profile.push(new THREE.Vector2(r, 0.19 * r * r));
  }
  const dishPaint = white.clone();
  Object.assign(dishPaint, { metalness: 0.25, roughness: 0.28 });
  const bowl = add(new THREE.LatheGeometry(profile, 64), dishPaint, 0, 0.6, 1.5);
  bowl.rotation.x = Math.PI / 2;
  add(new THREE.TorusGeometry(1.5, 0.035, 8, 72), alu, 0, 0.6, 1.93);
  add(new THREE.CylinderGeometry(0.09, 0.14, 0.3, 16), gold, 0, 0.6, 2.35).rotation.x = Math.PI / 2;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    rod([0, 0.6, 1.42], [Math.cos(a) * 1.45, 0.6 + Math.sin(a) * 1.45, 1.84], 0.022);
    if (k % 4 === 1) rod([Math.cos(a) * 1.4, 0.6 + Math.sin(a) * 1.4, 1.88], [0, 0.6, 2.42], 0.018);
  }
  rod([0, 0.6, 0.7], [0, 0.6, 1.5], 0.09);
  // the two wings, five panels each: glass over the cells, a frame, struts on the back
  for (const side of [-1, 1]) {
    rod([side * 0.75, 0, 0], [side * 1.9, 0, 0], 0.08);
    for (const y of [-0.8, 0.8]) rod([side * 0.75, 0, 0], [side * 1.92, y, 0], 0.04);
    for (let k = 0; k < 5; k++) {
      const x = side * (1.9 + 1.42 + k * 2.84);
      add(new THREE.BoxGeometry(2.78, 4.1, 0.05), dark, x, 0, 0);
      add(new THREE.PlaneGeometry(2.68, 4.0), glass, x, 0, 0.03);
      for (const y of [-2.05, 0, 2.05]) add(new THREE.BoxGeometry(2.8, 0.05, 0.08), alu, x, y, 0);
      for (const e of [-1.39, 1.39]) add(new THREE.BoxGeometry(0.04, 4.12, 0.08), alu, x + e, 0, 0);
      rod([x - 1.35, -2, -0.05], [x + 1.35, 2, -0.05], 0.02);
      rod([x - 1.35, 2, -0.05], [x + 1.35, -2, -0.05], 0.02);
      if (k < 4) for (const y of [-1.5, 1.5]) add(new THREE.CylinderGeometry(0.06, 0.06, 0.25, 10), gold, x + side * 1.42, y, 0); // hinges
    }
    // the antennas of the radar: thin rods across the wings
    for (const k of [1, 3, 4.8]) rod([side * (1.9 + k * 2.84), -4.2, -0.3], [side * (1.9 + k * 2.84), 4.2, -0.3], 0.04);
  }
  // the magnetometer boom with its sensors
  rod([0, 2.6, -0.5], [-0.5, 11, -0.5], 0.045);
  for (const t of [0.6, 0.78, 1]) add(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 14), blanket, -0.5 * t, 2.6 + 8.4 * t, -0.5);
  return model;
}
// ---- Europa Clipper at Europa (stage 3 of "europa-ocean", "view:europaclipper"): the picture of Europa with the probe in front of it, as
// it is to be from spring 2031 (NASA: launched on 14 October 2024, at Jupiter in April 2030). Not there yet, far too big and far from the
// surface in this picture; the caption says so.
EXHIBITS.europaclipper = {
  note: "clipperNote",
  hideSolar: true,
  label: () => "Europa",
  place() {
    return EXHIBITS.europa.place();
  },
  build(point, eye) {
    const group = EXHIBITS.europa.build(point, eye);
    group.userData.dive.visible = group.userData.line.visible = false;
    group.userData.extraMarks = [];
    const { rE, sun } = EXHIBITS.europa.at;
    const probe = europaClipperModel();
    probe.scale.setScalar((rE * 1.85) / 31);
    const light = new THREE.DirectionalLight(0xfff4e0, 3.4);
    light.position.copy(sun);
    light.target = probe;
    const fill = new THREE.DirectionalLight(0xbcd0ff, 0.9); // a soft light from the camera's side so the shadow side keeps its shape
    fill.position.copy(eye);
    fill.target = probe;
    const probeLabel = labelSprite("Europa Clipper", 256);
    probeLabel.center.set(0.5, 3.6); // under the probe, clear of Europa
    group.add(probe, light, fill);
    const front = eye.clone().sub(point).normalize();
    const right = point.clone().sub(eye).cross(camera.up).normalize();
    const up = right.clone().cross(point.clone().sub(eye)).normalize();
    Object.assign(group.userData, { probe, probeLabel, at: point.clone(), rE, front, right, up, extraMarks: [probeLabel] });
    return group;
  },
  step(model, t, now) {
    EXHIBITS.europa.step(model, t, now);
    const { probe, probeLabel, at, rE, front, right, up } = model.userData;
    const a = REDUCED_MOTION ? 0 : now * 0.12;
    const come = REDUCED_MOTION ? 1 : THREE.MathUtils.smoothstep(t, 1.5, 12); // from outside the picture on the left
    probe.position.copy(at).addScaledVector(right, rE * ((camera.aspect < 0.9 ? 0.15 : 0.55) * Math.sin(a) * come - (camera.aspect < 0.9 ? 3.2 : 6) * (1 - come) + (camera.aspect < 0.9 ? 0.5 : 1.8) * (REDUCED_MOTION ? 0 : THREE.MathUtils.smoothstep(t, 9, 32)))).addScaledVector(up, rE * (-0.75 + 0.08 * Math.cos(a * 0.7))).addScaledVector(front, rE * 2.1);
    probe.lookAt(at.clone().addScaledVector(front, rE * 9)); // the dish towards the camera
    probe.rotateY(0.45 + 0.1 * Math.sin(a * 0.6));
    probe.rotateX(0.25);
    probeLabel.position.copy(probe.position);
  },
};

// A cloud of dust as a volume that hides what is behind it (normal blending, not added light): dark red brown, ragged, uOn 0 to 1 lets it
// condense and thin out again. On a sphere of radius 1; drawn over the star (depthTest off), it lies in front of it.
const DUST_CLOUD_FRAGMENT = `
  uniform float uTime;
  uniform float uOn;
  ${VOLUME_RAY_GLSL}
  ${NOISE_GLSL}
  void main() {
    vec3 ro, rd;
    float t0, t1;
    if (!volumeRay(ro, rd, t0, t1)) discard;
    const int STEPS = ${VOLUME_STEPS};
    float dt = (t1 - t0) / float(STEPS);
    float t = t0 + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    float dens = 0.0;
    for (int i = 0; i < STEPS; i++) {
      vec3 p = ro + rd * t;
      float r = length(p);
      float n = 0.55 * noise(p * 2.5 + vec3(uTime * 0.01)) + 0.3 * noise(p * 5.5 - uTime * 0.02) + 0.15 * noise(p * 11.0);
      // the cloud grows from its middle: uOn moves the edge outwards; the noise frays it
      float d = (1.0 - smoothstep(uOn * 1.05 - 0.45, uOn * 1.05, r + 0.35 * (n - 0.5))) * smoothstep(0.35, 0.6, n + 0.25 * uOn);
      dens += d * dt * 2.6;
      t += dt;
    }
    float a = (1.0 - exp(-dens)) * 0.9 * min(1.0, uOn * 2.0);
    gl_FragColor = vec4(vec3(0.16, 0.06, 0.03), a);
  }`;

// ---- Betelgeuse and the Great Dimming (the discovery "betelgeuse-dimming", "view:betelgeuse")
// Its place from SIMBAD (ICRS, J2000: RA 05h 55m 10.31s, Dec +07 deg 24 min 25.4 s). Its distance: NASA about 725 light years; the parallax
// at SIMBAD (Hipparcos, 6.55 +- 0.83 mas) gives about 500, with a large error: the picture stands at 725, the caption gives both. A red
// supergiant, in place of the Sun past the orbit of Jupiter (NASA): a few huge boiling cells, an orange red glow round it. A film of 40
// seconds, over and over: a bubble of hot gas swells on the southern side, then a dark cloud of dust condenses from it in front of the
// south and hides part of the light, then it thins out again (ESO, eso2109: the darkening was especially in the south; the star had thrown
// out a bubble of gas, part of the surface cooled, the gas condensed to dust). Slowed down from months to seconds, much enlarged.
const BETELGEUSE = { ra: (5 + 55 / 60 + 10.305 / 3600) * 15, dec: 7 + 24 / 60 + 25.43 / 3600, ly: 725 };
const BETELGEUSE_FILM = 40; // seconds for one round of the film
EXHIBITS.betelgeuse = {
  note: "betelgeuseNote",
  pixelRatio: 1,
  label: () => ({ de: "Beteigeuze", ja: "ベテルギウス", bg: "Бетелгейзе" })[lang] ?? "Betelgeuse",
  place: () => nearStar(BETELGEUSE, 0.6),
  build(point, eye) {
    const group = new THREE.Group();
    const star = starSurface({ hot: 0xffc070, mid: 0xe8501c, cool: 0x5a1206, cells: 1.7, spots: 0 });
    const glow = corona(1.9, 1, 0xff6a28, 0x5a1006);
    const halo = starGlow(0xff7a3a, 1);
    const dust = volumeMesh(DUST_CLOUD_FRAGMENT, { uOn: { value: 0 } });
    dust.material.blending = THREE.NormalBlending;
    dust.material.side = THREE.FrontSide;
    dust.material.depthTest = false;
    dust.renderOrder = 2;
    // in front of the southern half, towards the camera (+z of the model, -y is south in the picture)
    dust.position.set(0.05, -0.5, 0.95);
    dust.scale.setScalar(0.75);
    group.add(star, glow, halo, dust);
    group.position.copy(point);
    const unit = modelUnit(point, eye, 1.6, 26);
    group.scale.setScalar(unit);
    group.lookAt(eye);
    for (const layer of halo.children) layer.material.uniforms.uSize.value *= unit * 3.5;
    // the bubble swells on the southern side, where the dust then forms
    star.material.uniforms.uFlareDir.value.set(0.05, -0.55, 0.83).normalize();
    // behind the button: one day it explodes. A flash, a shock front, glowing remains that spread (an artist's picture)
    const remains = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uGrow: { value: 0 }, uInside: { value: 0 }, uFront: { value: 0.05 }, uEye: { value: new THREE.Vector3() } }, vertexShader: LOCAL_VERTEX, fragmentShader: CRAB_FRAGMENT, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })
    );
    remains.scale.setScalar(2.5);
    const flash = starGlow(0xeaf2ff, 1);
    for (const layer of flash.children) layer.material.uniforms.uSize.value *= unit * 9;
    const shock = new THREE.Mesh(
      new THREE.SphereGeometry(1, 96, 64),
      new THREE.ShaderMaterial({ uniforms: { uOn: { value: 0 } }, vertexShader: "varying vec3 vN; varying vec3 vV; void main() { vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }", fragmentShader: "uniform float uOn; varying vec3 vN; varying vec3 vV; void main() { float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0); gl_FragColor = vec4(vec3(0.65, 0.82, 1.0) * rim * uOn, 1.0); }", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    const random = mulberry(725);
    const sparks = Array.from({ length: IS_MOBILE ? 700 : 2200 }, () => ({ dir: new THREE.Vector3().randomDirection(), speed: 0.35 + random() ** 2 * 1.3 }));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(sparks.length * 3), 3));
    const debris = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xffc080, size: 2.2, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    debris.frustumCulled = false;
    const rest = starGlow(0xcfe0ff, 1);
    for (const layer of rest.children) layer.material.uniforms.uSize.value *= unit * 0.7;
    group.add(remains, shock, debris, rest, flash);
    const then = labelSprite(({ de: "Eines Tages: Supernova (künstlerisch)", ja: "いつの日か超新星に（想像図）", bg: "Някой ден: свръхнова (художествено)" })[lang] ?? "One day: a supernova (artist's picture)", 512);
    then.position.copy(point);
    then.center.set(0.5, 8);
    then.visible = false;
    const words = ({ de: ["▶ Wenn er explodiert", "■ Stopp"], ja: ["▶ 爆発するとき", "■ 停止"], bg: ["▶ Когато избухне", "■ Стоп"] })[lang] ?? ["▶ When it explodes", "■ Stop"];
    const button = toggleButton(group, words[0], words[1]);
    group.userData = { star, glow, halo, dust, remains, flash, shock, debris, sparks, rest, then, button, on: null, off: null, extraMarks: [then] };
    // the story reaches the supernova: it starts by itself
    group.userData.stage = (view) => setToggle(group, view === "betelgeuseboom");
    return group;
  },
  // 2 to 8 s the bubble swells, 7 to 16 s the dust condenses and the star dims, until 26 s it stays, then it thins out by 34 s
  step(model, t, now) {
    const { star, glow, halo, dust } = model.userData;
    const S = THREE.MathUtils.smoothstep;
    star.material.uniforms.uTime.value = now * 0.5; // a giant boils slowly
    glow.material.uniforms.uTime.value = now;
    dust.material.uniforms.uTime.value = now;
    const f = REDUCED_MOTION ? 20 : t % BETELGEUSE_FILM;
    const bubble = S(f, 2, 6) * (1 - S(f, 8, 13));
    star.material.uniforms.uFlare.value = bubble * 0.16;
    const veil = S(f, 7, 16) * (1 - S(f, 26, 34));
    dust.material.uniforms.uOn.value = veil;
    const dim = 1 - 0.25 * veil; // the whole star a little dimmer too; the dust takes most of the south
    star.material.uniforms.uTint.value.setRGB(dim, dim, dim);
    for (const [i, layer] of halo.children.entries()) layer.material.uniforms.uOpacity.value = (i === 0 ? 0.5 : 0.2) * dim;
    setEye(glow);
    setEye(dust);
    // the explosion: the core collapses unseen, so the star stays calm; then the shock breaks through, the surface heats up
    // and turns blue white, the flash, and the remains spread; "stop" brings the star back in 3 s
    const { remains, flash, shock, debris, sparks, rest, then, on, off } = model.userData;
    const clock = performance.now();
    const fade = on === null ? 0 : off === null ? 1 : Math.max(0, 1 - (clock - off) / 3000);
    const x = on === null ? 0 : REDUCED_MOTION ? 14 : Math.max(0, (clock - on) / 1000 - 1.5);
    const blown = S(x, 2, 2.5) * fade; // how much of the star is gone
    const heat = S(x, 0.6, 2.3) * fade;
    if (heat > 0) star.material.uniforms.uTint.value.setRGB(dim + heat * 1.2, dim + heat * 2.1, dim + heat * 3.4);
    const swell = (1 + 0.06 * S(x, 1.2, 2.3)) * (1 - 0.97 * blown);
    star.scale.setScalar(fade > 0 ? swell : 1);
    star.visible = blown < 0.99;
    glow.visible = blown < 0.5;
    dust.visible = fade === 0;
    for (const layer of halo.children) layer.material.uniforms.uOpacity.value *= 1 - blown;
    const light = S(x, 1.8, 2.3) * (1 - S(x, 2.5, 5.5)) * fade;
    flash.visible = light > 0.01;
    for (const [i, layer] of flash.children.entries()) layer.material.uniforms.uOpacity.value = light * (i === 0 ? 1 : 0.6);
    remains.visible = shock.visible = debris.visible = rest.visible = x > 2.1 && fade > 0;
    then.visible = fade > 0.5;
    if (!remains.visible) return;
    const age = x - 2.1;
    remains.material.uniforms.uGrow.value = (1 - Math.exp(-age / 5)) * fade;
    remains.material.uniforms.uTime.value = (now * 0.25) % 1000; // calm: the remains drift, they do not flicker
    setEye(remains);
    shock.scale.setScalar(1 + age * 1.1);
    shock.material.uniforms.uOn.value = 0.8 * Math.max(0, 1 - age / 3.5) * fade;
    const array = debris.geometry.attributes.position.array;
    for (const [i, sp] of sparks.entries()) {
      const r = sp.speed * 2.3 * (1 - Math.exp(-age / 3.5)) + 0.03 * age * sp.speed;
      array.set([sp.dir.x * r, sp.dir.y * r, sp.dir.z * r], i * 3);
    }
    debris.geometry.attributes.position.needsUpdate = true;
    debris.material.opacity = fade * Math.max(0.25, 1 - age / 14);
    for (const [i, layer] of rest.children.entries()) layer.material.uniforms.uOpacity.value = S(age, 3, 7) * fade * (i === 0 ? 1 : 0.4);
  },
};

// ---- The Sun: an eruption and its end (the learning step "The Sun": "view:sunflare" and "view:sunend")
// Two artist's pictures of our own Sun, drawn at its place (the Sun of the map is hidden behind them: hideSun). What they show is from NASA
// Science (Sun Facts, Sunspots): flares are the most powerful explosions in the Solar System and can come with coronal mass ejections,
// clouds of particles that can reach the Earth; in about 5 billion years the Sun becomes a red giant that engulfs Mercury and Venus and
// possibly the Earth, then sheds its outer layers (a planetary nebula) and ends as a white dwarf, usually about as big as the Earth. Much
// sped up; the sizes are not to scale (the caption says so); the Earth stays open, as NASA says "possibly".
const SUN_TEXT = {
  en: {
    flare: "Solar eruption (artist's picture)",
    end: "The end of the Sun (artist's picture)",
    legend: ["Prominence: loop of hot gas", "Flare: flash of light", "Coronal mass ejection"],
    again: "▶ Again from the start",
    stage: ["Today: hydrogen becomes helium", "Red giant: swallows Mercury, Venus, maybe Earth", "Outer layers drift off: a planetary nebula", "Left over: a white dwarf"],
    planets: { mercury: "Mercury", venus: "Venus", earth: "Earth" },
    dwarf: "White dwarf",
  },
  de: {
    flare: "Sonneneruption (künstlerisch)",
    end: "Das Ende der Sonne (künstlerisch)",
    legend: ["Protuberanz: Bogen aus Gas", "Flare: Lichtblitz", "Koronaler Massenauswurf"],
    again: "▶ Nochmal von vorn",
    stage: ["Heute: Wasserstoff wird zu Helium", "Roter Riese: schluckt Merkur, Venus, vielleicht die Erde", "Die Hülle treibt fort: planetarischer Nebel", "Übrig bleibt ein Weißer Zwerg"],
    planets: { mercury: "Merkur", venus: "Venus", earth: "Erde" },
    dwarf: "Weißer Zwerg",
  },
  ja: {
    flare: "太陽の噴出（想像図）",
    end: "太陽の最期（想像図）",
    legend: ["プロミネンス：熱いガスのループ", "フレア：光の爆発", "コロナ質量放出"],
    again: "▶ もう一度はじめから",
    stage: ["今：水素がヘリウムになる", "赤色巨星：水星、金星、もしかすると地球ものみこむ", "外側の層が流れ去る：惑星状星雲", "残るのは白色矮星"],
    planets: { mercury: "水星", venus: "金星", earth: "地球" },
    dwarf: "白色矮星",
  },
  bg: {
    flare: "Слънчево изригване (художествено)",
    end: "Краят на Слънцето (художествено)",
    legend: ["Протуберанс: дъга от горещ газ", "Слънчево избухване: проблясък светлина", "Коронално изхвърляне на маса"],
    again: "▶ Отново от началото",
    stage: ["Днес: водородът става хелий", "Червен гигант: поглъща Меркурий, Венера, може би Земята", "Външните слоеве се отнасят: планетарна мъглявина", "Остава бяло джудже"],
    planets: { mercury: "Меркурий", venus: "Венера", earth: "Земята" },
    dwarf: "Бяло джудже",
  },
};
const sunText = () => SUN_TEXT[lang] ?? SUN_TEXT.en;
const sunPlace = (towards, away) => {
  const point = solar.group.getWorldPosition(new THREE.Vector3());
  return { point, eye: point.clone().addScaledVector(towards.clone().normalize(), away) };
};
// a button that starts the film again (the film runs by itself, over and over)
const restartButton = (model) => ({
  text: sunText().again,
  press: () => (model.userData.restart = model.userData.lastT ?? 0),
});
const filmTime = (model, t, length) => (REDUCED_MOTION ? null : Math.max(0, t - (model.userData.restart ?? 0)) % length);

const SUN_FLARE_FILM = 28; // seconds
EXHIBITS.sunflare = {
  note: "sunflareNote",
  hideSolar: true,
  hideSun: true,
  label: () => sunText().flare,
  place: () => sunPlace(new THREE.Vector3(0, 0.1, 1), 0.3),
  build(point, eye) {
    const group = new THREE.Group();
    const star = starSurface({ hot: 0xfff6d0, mid: 0xffc13d, cool: 0xf0a232, cells: 5.5, spots: 0.25 });
    const glow = corona(2.0, 1, 0xffd27a, 0x6a2c06);
    const halo = starGlow(0xffc060, 1);
    group.add(star, glow, halo);
    group.position.copy(point);
    const unit = modelUnit(point, eye, 2.7, 26);
    group.scale.setScalar(unit);
    for (const layer of halo.children) layer.material.uniforms.uSize.value *= unit * 3.2;
    // where it happens: on the right edge of the disc, a little up
    const dir = new THREE.Vector3(0.95, 0.3, 0.1).normalize();
    const along = new THREE.Vector3(-0.3, 0.95, 0).normalize();
    star.material.uniforms.uFlareDir.value.copy(dir);
    // three loops of hot gas over the surface (the biggest breaks): a tube each; it grows by scaling it from the middle of the Sun, its feet
    // sink under the surface
    const tubeMaterial = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
    const loops = [
      { shift: 0, span: 0.34, height: 0.6, start: 1, thick: 1 },
      { shift: 0.36, span: 0.2, height: 0.34, start: 0.4, thick: 0.7 },
      { shift: -0.33, span: 0.22, height: 0.4, start: 2, thick: 0.75 },
    ].map((l) => {
      const points = Array.from({ length: 28 }, (_, i) => {
        const u = i / 27;
        const foot = dir.clone().addScaledVector(along, l.shift + l.span * (u - 0.5) * 2).normalize().multiplyScalar(0.985);
        return foot.multiplyScalar(1 + l.height * Math.sin(Math.PI * u) ** 0.85);
      });
      const curve = new THREE.CatmullRomCurve3(points);
      const holder = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.11 * l.thick, 10), tubeMaterial(0xff4a14, 0.7));
      const inner = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.045 * l.thick, 8), tubeMaterial(0xffd9a0, 0.9));
      holder.add(outer, inner);
      group.add(holder);
      return { ...l, holder, outer, inner };
    });
    const main = loops[0];
    // the cloud of the ejection: many particles in a cone round the direction of the eruption, white hot at the front and red behind
    const random = mulberry(41);
    const count = IS_MOBILE ? 1400 : 3800;
    const parts = Array.from({ length: count }, () => {
      const jitter = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(1.05);
      return { dir: dir.clone().add(jitter).normalize(), speed: 0.45 + random() ** 1.4 * 1.4, delay: random() * 0.9 };
    });
    const colours = new Float32Array(count * 3);
    const hot = new THREE.Color(0xffffff);
    const warm = new THREE.Color(0xffa24a);
    const cold = new THREE.Color(0xc83a12);
    const tmp = new THREE.Color();
    for (const [i, p] of parts.entries()) {
      const k = (p.speed - 0.45) / 1.4;
      (k > 0.6 ? tmp.copy(warm).lerp(hot, (k - 0.6) / 0.4) : tmp.copy(cold).lerp(warm, k / 0.6)).toArray(colours, i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
    const cloud = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    cloud.frustumCulled = false;
    // the bloom of the flash, the front of the cloud, and a ring that runs over the surface from the place of the flash
    const bloom = starGlow(0xffffff, 1);
    for (const layer of bloom.children) layer.material.uniforms.uSize.value *= unit * 5;
    bloom.position.copy(dir).multiplyScalar(1.02);
    bloom.visible = false;
    const front = starGlow(0xffb060, 1);
    for (const layer of front.children) layer.material.uniforms.uSize.value *= unit * 2.4;
    front.visible = false;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 96), new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.position.copy(dir).multiplyScalar(1.015);
    ring.lookAt(dir.clone().multiplyScalar(3));
    ring.visible = false;
    group.add(cloud, bloom, front, ring);
    const words = sunText();
    group.userData = { star, glow, halo, loops, main, cloud, bloom, front, ring, parts, dir, unit, legend: [["#ff5a1f", words.legend[0]], ["#ffffff", words.legend[1]], ["#ffc080", words.legend[2]]] };
    group.userData.button = restartButton(group);
    return group;
  },
  // 0.4 to 7 s the loops rise, at 6 s the flash builds, 6.8 s it breaks: a white bloom, a ring over the surface, the loops tear and the
  // cloud rushes out, until about 26 s it thins out
  step(model, t, now) {
    const d = model.userData;
    const S = THREE.MathUtils.smoothstep;
    d.lastT = t;
    d.star.material.uniforms.uTime.value = now * 0.5;
    d.glow.material.uniforms.uTime.value = now;
    const f = filmTime(model, t, SUN_FLARE_FILM) ?? 9;
    const flash = S(f, 5.6, 6.8) * (1 - S(f, 7.1, 12.5));
    const burst = S(f, 6.7, 7.0) * (1 - S(f, 7.0, 9.5));
    d.glow.scale.setScalar(2.0 * (1 + 0.14 * flash));
    setEye(d.glow);
    for (const l of d.loops) {
      const rise = S(f, l.start, l.start + 6);
      const gone = S(f, 6.9 + (l === d.main ? 0.4 : 0), 10.5);
      const k = (0.98 / (1 + l.height)) * (1 - rise) + rise * (1 + 0.1 * Math.sin(now * 2 + l.shift * 9) * (1 - gone)) * (1 - 0.3 * gone);
      l.holder.scale.setScalar(k + 1e-4);
      const fade = S(f, l.start, l.start + 2) * (1 - gone);
      l.outer.material.opacity = 0.8 * fade * (0.85 + 0.15 * Math.sin(now * 3 + l.shift * 7));
      l.inner.material.opacity = 0.9 * fade;
      l.holder.visible = fade > 0.01;
    }
    d.star.material.uniforms.uFlare.value = flash * 1.0;
    for (const [i, layer] of d.halo.children.entries()) layer.material.uniforms.uOpacity.value = (i === 0 ? 0.5 : 0.2) * (1 + flash * 1.6);
    // the bloom and the ring
    d.bloom.visible = burst > 0.01 || flash > 0.2;
    for (const [i, layer] of d.bloom.children.entries()) layer.material.uniforms.uOpacity.value = (i === 0 ? 1 : 0.6) * Math.max(burst, flash * 0.6);
    const ringAge = f - 6.9;
    d.ring.visible = ringAge > 0 && ringAge < 4;
    if (d.ring.visible) {
      d.ring.scale.setScalar(0.12 + 1.5 * (1 - Math.exp(-ringAge * 0.9)));
      d.ring.material.opacity = 0.9 * (1 - S(ringAge, 0.2, 4));
    }
    // the cloud
    const age = f - 6.9;
    const on = age > 0;
    d.cloud.visible = on;
    d.front.visible = on && age < 16;
    if (!on) return;
    const array = d.cloud.geometry.attributes.position.array;
    for (const [i, p] of d.parts.entries()) {
      const a = Math.max(0, age - p.delay);
      const r = 1.02 + p.speed * 0.34 * a;
      array.set([p.dir.x * r, p.dir.y * r, p.dir.z * r], i * 3);
    }
    d.cloud.geometry.attributes.position.needsUpdate = true;
    d.cloud.material.opacity = S(age, 0, 0.5) * (1 - S(age, 13, 20));
    d.front.position.copy(d.dir).multiplyScalar(1.02 + 0.34 * 1.2 * age);
    for (const [i, layer] of d.front.children.entries()) layer.material.uniforms.uOpacity.value = (i === 0 ? 0.6 : 0.3) * (1 - S(age, 5, 13));
  },
};

// the orbits of the end of the Sun, in units of the Sun's radius of the picture: the real distances (Mercury 0.387, Venus 0.723, Earth 1 au)
// times 7.75, so that the swollen Sun just stops short of the Earth's orbit
const SUN_END_FILM = 46;
const SUN_END_ORBITS = [
  { id: "mercury", au: 0.387, size: 0.3, low: 0x3a3733, high: 0x9a958c, seed: 2, speed: 1.4 },
  { id: "venus", au: 0.723, size: 0.42, low: 0x9a6a2a, high: 0xe8c878, seed: 4, speed: 0.55, air: 0.5 },
  { id: "earth", au: 1, size: 0.46, low: 0x16407a, high: 0x3f8f4f, seed: 6, speed: 0.34, ice: 0.2, air: 0.6 },
];
const SUN_END_K = 7.75;
const WHITE_DWARF = { hot: new THREE.Color(0xffffff), mid: new THREE.Color(0xdfeaff), cool: new THREE.Color(0xbcd0ff) }; // blue white
// the radius of the Sun in the film (seconds f): small, swelling to a red giant (just short of the Earth's orbit), shrinking to a white dwarf, gone, back
function sunEndRadius(f) {
  const S = THREE.MathUtils.smoothstep;
  if (f < 24) return 1 + 6.3 * S(f, 4, 22);
  if (f < 33) return 7.3 - 6.7 * S(f, 24, 32);
  if (f < 41) return 0.6;
  if (f < 43) return 0.6 * (1 - S(f, 41, 43));
  return S(f, 43, 45);
}
const sunEndStage = (f) => (f < 4 ? 0 : f < 23 ? 1 : f < 33 ? 2 : f < 41 ? 3 : 0);
EXHIBITS.sunend = {
  note: "sunendNote",
  hideSolar: true,
  hideSun: true,
  label: () => sunText().end,
  place: () => sunPlace(new THREE.Vector3(0, 0.62, 0.78), 0.34),
  build(point, eye) {
    const group = new THREE.Group();
    const star = starSurface({ hot: 0xfff6d0, mid: 0xffc13d, cool: 0xf0a232, cells: 5.5, spots: 0.2 });
    const glow = corona(2.0, 1, 0xffd27a, 0x6a2c06);
    const halo = starGlow(0xffc060, 1);
    group.add(star, glow, halo);
    group.position.copy(point);
    const unit = modelUnit(point, eye, 9.4, 26);
    group.scale.setScalar(unit);
    const words = sunText();
    // orbits and planets
    const marks = [];
    const planets = SUN_END_ORBITS.map((o) => {
      const radius = o.au * SUN_END_K;
      const ring = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(Array.from({ length: 96 }, (_, i) => new THREE.Vector3(Math.cos((i / 96) * Math.PI * 2) * radius, 0, Math.sin((i / 96) * Math.PI * 2) * radius))),
        new THREE.LineBasicMaterial({ color: 0x8aa2c8, transparent: true, opacity: 0.28 })
      );
      group.add(ring);
      const body = realWorld(INNER_NAME[o.id]);
      const mesh = body.mesh;
      mesh.scale.setScalar(o.size);
      group.add(mesh);
      const label = labelSprite(words.planets[o.id]);
      label.center.set(0.5, -1.7);
      marks.push(label);
      return { ...o, radius, mesh, label, body, phase: o.seed * 1.7 };
    });
    // the "perhaps" at the Earth, and the name of the white dwarf
    const maybe = labelSprite("?");
    maybe.center.set(0.5, -3);
    const dwarfLabel = labelSprite(words.dwarf);
    dwarfLabel.center.set(0.5, 2.4);
    marks.push(maybe, dwarfLabel);
    // the shed layers: points in a thick shell, teal, red and blue, as the glowing gas of a planetary nebula looks in pictures
    const random = mulberry(97);
    const count = IS_MOBILE ? 900 : 2600;
    const shell = Array.from({ length: count }, () => {
      const dir = new THREE.Vector3(random() * 2 - 1, (random() * 2 - 1) * 0.75, random() * 2 - 1).normalize();
      return { dir, j: 0.8 + random() * 0.4, c: random() };
    });
    const colours = new Float32Array(count * 3);
    for (const [i, p] of shell.entries()) {
      const c = p.c < 0.5 ? [0.3, 0.85, 0.8] : p.c < 0.8 ? [1, 0.4, 0.35] : [0.5, 0.65, 1];
      colours.set(c, i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
    const nebula = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    nebula.frustumCulled = false;
    group.add(nebula);
    const legend = [["#ffb53c", words.stage[0]]];
    group.userData = { star, glow, halo, planets, nebula, shell, maybe, dwarfLabel, unit, legend, extraMarks: [...marks], stageNow: -1 };
    group.userData.button = restartButton(group);
    return group;
  },
  step(model, t, now) {
    const d = model.userData;
    const S = THREE.MathUtils.smoothstep;
    d.lastT = t;
    const f = filmTime(model, t, SUN_END_FILM) ?? 20;
    const r = sunEndRadius(f);
    const giant = Math.min(1, Math.max(0, (r - 1) / 6.3));
    const dwarf = f >= 24 ? S(f, 24, 31) : 0;
    const u = d.star.material.uniforms;
    u.uTime.value = now * 0.5;
    u.uCells.value = 5.5 - 3.4 * giant;
    // yellow, red as it swells, blue white as a dwarf
    const rgb = [1 - 0.1 * giant, 1 - 0.66 * giant, 1 - 0.9 * giant];
    u.uTint.value.setRGB(rgb[0] + dwarf * (0.9 - rgb[0]), rgb[1] + dwarf * (1.05 - rgb[1]), rgb[2] + dwarf * (1.7 - rgb[2]));
    u.uHot.value.set(0xfff6d0).lerp(WHITE_DWARF.hot, dwarf);
    u.uMid.value.set(0xffc13d).lerp(WHITE_DWARF.mid, dwarf);
    u.uCool.value.set(0xf0a232).lerp(WHITE_DWARF.cool, dwarf);
    d.star.scale.setScalar(Math.max(r, 0.001));
    d.star.visible = r > 0.01;
    // the gas round it and its glow follow its size; a dwarf has no corona of that kind
    d.glow.visible = r > 0.9 && f < 24 || (f >= 43);
    d.glow.scale.setScalar(Math.max(r, 0.01) * 2.0);
    d.glow.material.uniforms.uTime.value = now;
    const glowColour = giant > 0 ? [0xff6a38, 0x5a1006] : [0xffd27a, 0x6a2c06];
    d.glow.material.uniforms.uColor.value.set(glowColour[0]);
    d.glow.material.uniforms.uEdge.value.set(glowColour[1]);
    setEye(d.glow);
    for (const [i, layer] of d.halo.children.entries()) {
      layer.material.uniforms.uSize.value = d.unit * Math.max(r * 3.2, 1.5) * (i === 0 ? 1 : 2.4);
      layer.material.uniforms.uColor.value.setRGB(1 - 0.2 * giant + dwarf * -0.1, 0.78 - 0.4 * giant + dwarf * 0.2, 0.38 - 0.2 * giant + dwarf * 0.6);
      layer.material.uniforms.uOpacity.value = (i === 0 ? 0.5 : 0.2) * (1 + dwarf * 0.6);
    }
    // the planets go round; a planet inside the swollen Sun is gone, the Earth stays (open)
    const world = new THREE.Vector3();
    for (const p of d.planets) {
      const angle = p.phase + p.speed * (f + 1);
      p.mesh.position.set(Math.cos(angle) * p.radius, 0, Math.sin(angle) * p.radius);
      p.body.spin(now * 0.15);
      p.body.light(p.mesh.position.clone().negate());
      let sc = 1;
      if (p.id !== "earth") sc = f < 24 ? 1 - S(r, p.radius - p.size - 0.3, p.radius - p.size + 0.05) : f < 42 ? 0 : S(f, 42, 43.5);
      p.mesh.scale.setScalar(Math.max(p.size * sc, 1e-4));
      p.mesh.visible = sc > 0.02;
      model.localToWorld(world.copy(p.mesh.position));
      p.label.position.copy(world);
      p.label.visible = sc > 0.5;
      if (p.id === "earth") d.maybe.position.copy(world);
    }
    const earthMaybe = f >= 19 && f < 42;
    d.maybe.visible = earthMaybe;
    d.dwarfLabel.position.copy(model.position);
    d.dwarfLabel.visible = f >= 33 && f < 41;
    // the shed layers
    const age = f - 23;
    d.nebula.visible = age > 0 && age < 20;
    if (d.nebula.visible) {
      const array = d.nebula.geometry.attributes.position.array;
      for (const [i, p] of d.shell.entries()) {
        const rr = (7.2 + 0.2 * age) * p.j;
        array.set([p.dir.x * rr, p.dir.y * rr, p.dir.z * rr], i * 3);
      }
      d.nebula.geometry.attributes.position.needsUpdate = true;
      d.nebula.material.opacity = S(age, 0, 1.5) * (1 - S(age, 10, 19));
    }
    // the caption of the stage
    const stage = sunEndStage(f);
    if (stage !== d.stageNow) {
      d.stageNow = stage;
      const row = document.querySelector("#exhibit-legend span");
      if (row?.lastChild) row.lastChild.nodeValue = sunText().stage[stage];
    }
  },
};

// ---- "The inner planets" step in 3D (innerplay.js): the four worlds side by side, and a flight round the Sun
const INNER_TEXT = {
  en: {
    worlds: "The four rocky planets (artist's pictures)",
    flyby: "A year on each rocky planet (artist's picture)",
    worldsLegend: [["#b5a8a0", "Mercury: 4,879 km"], ["#e8c878", "Venus: 12,104 km"], ["#4a8fd0", "Earth: 12,756 km"], ["#d1603d", "Mars: 6,792 km"]],
    flybyLegend: [["#b5a8a0", "Mercury: 1 year = 88 days"], ["#e8c878", "Venus: 225 days"], ["#4a8fd0", "Earth: 365 days"], ["#d1603d", "Mars: 687 days"]],
    names: { mercury: "Mercury", venus: "Venus", earth: "Earth", mars: "Mars" },
  },
  de: {
    worlds: "Die vier Felsenplaneten (künstlerisch)",
    flyby: "Ein Jahr auf jedem Felsenplaneten (künstlerisch)",
    worldsLegend: [["#b5a8a0", "Merkur: 4.879 km"], ["#e8c878", "Venus: 12.104 km"], ["#4a8fd0", "Erde: 12.756 km"], ["#d1603d", "Mars: 6.792 km"]],
    flybyLegend: [["#b5a8a0", "Merkur: 1 Jahr = 88 Tage"], ["#e8c878", "Venus: 225 Tage"], ["#4a8fd0", "Erde: 365 Tage"], ["#d1603d", "Mars: 687 Tage"]],
    names: { mercury: "Merkur", venus: "Venus", earth: "Erde", mars: "Mars" },
  },
  ja: {
    worlds: "4つの岩石惑星（想像図）",
    flyby: "それぞれの岩石惑星の1年（想像図）",
    worldsLegend: [["#b5a8a0", "水星：4,879 km"], ["#e8c878", "金星：12,104 km"], ["#4a8fd0", "地球：12,756 km"], ["#d1603d", "火星：6,792 km"]],
    flybyLegend: [["#b5a8a0", "水星：1年 = 88日"], ["#e8c878", "金星：225日"], ["#4a8fd0", "地球：365日"], ["#d1603d", "火星：687日"]],
    names: { mercury: "水星", venus: "金星", earth: "地球", mars: "火星" },
  },
  bg: {
    worlds: "Четирите скалисти планети (художествено)",
    flyby: "Една година на всяка скалиста планета (художествено)",
    worldsLegend: [["#b5a8a0", "Меркурий: 4879 km"], ["#e8c878", "Венера: 12 104 km"], ["#4a8fd0", "Земята: 12 756 km"], ["#d1603d", "Марс: 6792 km"]],
    flybyLegend: [["#b5a8a0", "Меркурий: 1 година = 88 дни"], ["#e8c878", "Венера: 225 дни"], ["#4a8fd0", "Земята: 365 дни"], ["#d1603d", "Марс: 687 дни"]],
    names: { mercury: "Меркурий", venus: "Венера", earth: "Земята", mars: "Марс" },
  },
};
const innerText = () => INNER_TEXT[lang] ?? INNER_TEXT.en;
// A world of our own system for a picture of the story, made with the same maps and materials as the Solar System of the map (Mercury: the
// MESSENGER mosaic, Mars: the Viking mosaic, Earth: the NASA maps with clouds and air, Venus: painted by the program, as there is no usable
// map). lightAt: where the light comes from (from the planet towards the Sun); spin(turns): turns the ground (and the clouds).
function realWorld(name, lightAt = new THREE.Vector3(-0.6, 0.35, 0.7), { air = true } = {}) {
  const p = PLANETS.find((x) => x.name === name);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), planetMaterial(p));
  const clouds = p.earth && air ? addClouds(mesh, 1) : null;
  if (p.earth && air) addAtmosphere(mesh, 1);
  const world = {
    mesh,
    clouds,
    light(dir) {
      mesh.material.uniforms?.uLightDir?.value.copy(dir).normalize();
    },
    spin(turns) {
      const angle = (turns - Math.floor(turns)) * Math.PI * 2;
      const u = mesh.material.uniforms;
      if (u?.uSpin) u.uSpin.value = angle;
      else if (mesh.material.map) mesh.material.map.offset.x = -angle / (Math.PI * 2);
      if (clouds) clouds.rotation.y = angle * 1.04;
    },
  };
  world.light(lightAt);
  return world;
}
// radius relative to the Earth (diameters of the NASA fact sheet: 4,879, 12,104, 12,756, 6,792 km), the look, and the orbit
const INNER_NAME = { mercury: "Mercury", venus: "Venus", earth: "Earth", mars: "Mars" };
const INNER_WORLDS = [
  { id: "mercury", r: 0.383, au: 0.387, days: 88.0, low: 0x3a3733, high: 0x9a958c, seed: 2 },
  { id: "venus", r: 0.949, au: 0.723, days: 224.7, low: 0x9a6a2a, high: 0xe8c878, seed: 4, air: 0.5 },
  { id: "earth", r: 1, au: 1, days: 365.2, low: 0x16407a, high: 0x3f8f4f, seed: 6, ice: 0.2, air: 0.6 },
  { id: "mars", r: 0.532, au: 1.524, days: 687.0, low: 0x6b2d1a, high: 0xd1603d, seed: 8, air: 0.08 },
];
EXHIBITS.innerworlds = {
  note: "innerworldsNote",
  hideSolar: true,
  hideSun: true,
  label: () => innerText().worlds,
  place: () => sunPlace(new THREE.Vector3(0, 0.12, 1), 0.3),
  build(point, eye) {
    const group = new THREE.Group();
    group.position.copy(point);
    const unit = modelUnit(point, eye, IS_MOBILE ? 4.8 : 3.8, 26);
    group.scale.setScalar(unit);
    // side by side, the sizes true to each other (the gaps are not the distances)
    const gap = 0.5;
    let x = 0;
    const words = innerText();
    const marks = [];
    const planets = INNER_WORLDS.map((w, i) => {
      x += (i ? INNER_WORLDS[i - 1].r + gap : 0) + w.r;
      const body = realWorld(INNER_NAME[w.id]);
      const mesh = body.mesh;
      mesh.scale.setScalar(w.r);
      mesh.position.set(x, 0, 0);
      group.add(mesh);
      const label = labelSprite(words.names[w.id]);
      label.center.set(0.5, i % 2 ? 3.4 : -2.2 / Math.max(w.r, 0.7)); // one above, one below: side by side the names would cover each other
      label.userData.always = true; // staggered by hand, so the name-clearing must not hide them
      marks.push(label);
      return { ...w, mesh, label, body };
    });
    for (const p of planets) p.mesh.position.x -= x / 2;
    const lamp = new THREE.DirectionalLight(0xffffff, 4.5); // the maps of Mercury and Mars are lit by the lights of the scene: one from the same side as the others
    lamp.position.set(-6, 3.5, 7);
    group.add(lamp);
    group.userData = { planets, unit, legend: words.worldsLegend, extraMarks: [...marks] };
    return group;
  },
  step(model, t, now) {
    const d = model.userData;
    const world = new THREE.Vector3();
    for (const [i, p] of d.planets.entries()) {
      p.body.spin(now * (p.id === "venus" ? -0.01 : 0.04)); // Venus turns the other way (NASA: retrograde), very slowly
      model.localToWorld(world.copy(p.mesh.position));
      p.label.position.copy(world);
    }
  },
};

const INNER_FLYBY_SPEED = 30; // days of the picture in one second
EXHIBITS.innerflyby = {
  note: "innerflybyNote",
  hideSolar: true,
  hideSun: true,
  label: () => innerText().flyby,
  place: () => sunPlace(new THREE.Vector3(0, 0.62, 0.78), 0.34),
  build(point, eye) {
    const group = new THREE.Group();
    const star = starSurface({ hot: 0xfff6d0, mid: 0xffc13d, cool: 0xf0a232, cells: 5.5, spots: 0.2 });
    star.scale.setScalar(0.5);
    const glow = corona(2.0, 1, 0xffd27a, 0x6a2c06);
    glow.scale.setScalar(1);
    const halo = starGlow(0xffc060, 1);
    group.add(star, glow, halo);
    group.position.copy(point);
    const unit = modelUnit(point, eye, IS_MOBILE ? 5.4 : 4.9, 26);
    group.scale.setScalar(unit);
    for (const layer of halo.children) layer.material.uniforms.uSize.value *= unit * 1.6;
    const words = innerText();
    const K = 3; // the orbits: the real distances (0.387, 0.723, 1, 1.524 au) times 3
    const marks = [];
    const planets = INNER_WORLDS.map((w, i) => {
      const radius = w.au * K;
      group.add(
        new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(Array.from({ length: 96 }, (_, k) => new THREE.Vector3(Math.cos((k / 96) * Math.PI * 2) * radius, 0, Math.sin((k / 96) * Math.PI * 2) * radius))),
          new THREE.LineBasicMaterial({ color: 0x8aa2c8, transparent: true, opacity: 0.3 })
        )
      );
      const body = realWorld(INNER_NAME[w.id]);
      const mesh = body.mesh;
      mesh.scale.setScalar(0.1 + 0.16 * w.r); // sizes much too large to be seen: not to scale
      group.add(mesh);
      const label = labelSprite(words.names[w.id]);
      label.center.set(0.5, -2.3);
      marks.push(label);
      return { ...w, radius, mesh, label, body, phase: i * 1.9 };
    });
    group.userData = { star, glow, halo, planets, unit, legend: words.flybyLegend, extraMarks: [...marks] };
    return group;
  },
  step(model, t, now) {
    const d = model.userData;
    d.star.material.uniforms.uTime.value = now * 0.5;
    d.glow.material.uniforms.uTime.value = now;
    setEye(d.glow);
    const days = REDUCED_MOTION ? 40 : t * INNER_FLYBY_SPEED;
    const world = new THREE.Vector3();
    for (const p of d.planets) {
      const angle = p.phase + (days / p.days) * Math.PI * 2; // the real orbital periods: Mercury goes round 7.8 times while Mars goes round once
      p.mesh.position.set(Math.cos(angle) * p.radius, 0, Math.sin(angle) * p.radius);
      p.body.spin(now * 0.15);
      p.body.light(p.mesh.position.clone().negate()); // the Sun is in the middle
      model.localToWorld(world.copy(p.mesh.position));
      p.label.position.copy(world);
    }
  },
};


// ---- the inside of the rocky planets: a cut through each one (a piece of the eighth part is taken away), the layers to the scale of the radius.
// NASA Science (science.nasa.gov, facts of each planet, read in December 2026): Mercury: a core with a radius of about 2,074 km (85 % of the
// planet's radius), partly molten; the outer shell (mantle and crust) only about 400 km. Venus: an iron core, a hot rock mantle and a thin
// crust, like the Earth; no sizes are given, so the cut is a sketch with the proportions of the Earth. Earth: inner core of iron and nickel (radius
// 1,221 km, solid), outer core (2,300 km thick, liquid), mantle (2,900 km thick), crust (5 km under the sea, 30 km on land). Mars: a core of
// 1,500 to 2,100 km radius (the picture shows the middle), mantle 1,240 to 1,880 km thick, crust 10 to 50 km. The crust is drawn thicker than it is.
const INSIDE_COLOURS = { crust: 0x8a7a6a, mantle: 0xc4552a, core: 0xf0a030, inner: 0xfff0b0, gas: 0xe8d8b8, liquidH: 0x5f86d0, metalH: 0xa8b4cc, fuzzy: 0xc08a50, rock: 0x8a6a4a, ice: 0x3fc8d2 }; // the last six: the giants
const INSIDE_LAYERS = {
  mercury: [{ r: 0.85, c: "core" }, { r: 0.98, c: "mantle" }, { r: 1, c: "crust" }],
  venus: [{ r: 0.553, c: "core" }, { r: 0.98, c: "mantle" }, { r: 1, c: "crust" }],
  earth: [{ r: 0.192, c: "inner" }, { r: 0.553, c: "core" }, { r: 0.98, c: "mantle" }, { r: 1, c: "crust" }],
  mars: [{ r: 0.53, c: "core" }, { r: 0.98, c: "mantle" }, { r: 1, c: "crust" }],
};
// a part of a sphere that keeps the map of the whole one (SphereGeometry stretches the map over the part, so the uv are set again)
function spherePart(phiStart, phiLength, thetaStart, thetaLength) {
  const geometry = new THREE.SphereGeometry(1, 64, 48, phiStart, phiLength, thetaStart, thetaLength);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (phiStart + uv.getX(i) * phiLength) / (Math.PI * 2), 1 - (thetaStart + (1 - uv.getY(i)) * thetaLength) / Math.PI);
  return geometry;
}
// the cut: the surface of the planet (with its real map) with the octant x, y, z > 0 missing, and in the three cut faces the layers
function cutPlanet(name, layers) {
  const body = realWorld(name, undefined, { air: false });
  const group = new THREE.Group();
  const material = body.mesh.material;
  if (material.uniforms?.uFlatten) material.uniforms.uFlatten.value = 1; // the giants are drawn round here, so that the cut faces fit the shell
  group.add(
    new THREE.Mesh(spherePart(0, Math.PI * 2, Math.PI / 2, Math.PI / 2), material), // the lower half
    new THREE.Mesh(spherePart(Math.PI, Math.PI * 1.5, 0, Math.PI / 2), material) // the upper half without the quarter
  );
  const faces = new THREE.Group();
  let inner = 0;
  for (const layer of layers) {
    const geometry = inner ? new THREE.RingGeometry(inner, layer.r, 40, 1, 0, Math.PI / 2) : new THREE.CircleGeometry(layer.r, 40, 0, Math.PI / 2);
    const face = new THREE.MeshLambertMaterial({ color: INSIDE_COLOURS[layer.c], side: THREE.DoubleSide, emissive: INSIDE_COLOURS[layer.c], emissiveIntensity: 0.18 });
    const z = new THREE.Mesh(geometry, face); // z = 0: x, y > 0
    const y = new THREE.Mesh(geometry, face);
    y.rotation.x = Math.PI / 2; // y = 0: x, z > 0
    const x = new THREE.Mesh(geometry, face);
    x.rotation.y = -Math.PI / 2; // x = 0: y, z > 0
    faces.add(x, y, z);
    inner = layer.r;
  }
  group.add(faces);
  return { group, body };
}
const INSIDE_TEXT = {
  en: {
    title: "Inside the rocky planets (artist's pictures, cut open)",
    legend: [["#8a7a6a", "Crust (drawn thicker)"], ["#c4552a", "Mantle"], ["#f0a030", "Core"], ["#fff0b0", "Inner core, solid (Earth)"]],
  },
  de: {
    title: "Im Innern der Felsenplaneten (künstlerisch, aufgeschnitten)",
    legend: [["#8a7a6a", "Kruste (dicker gezeichnet)"], ["#c4552a", "Mantel"], ["#f0a030", "Kern"], ["#fff0b0", "Innerer Kern, fest (Erde)"]],
  },
  ja: {
    title: "岩石惑星の内部（想像図、断面）",
    legend: [["#8a7a6a", "地殻（厚めに描いています）"], ["#c4552a", "マントル"], ["#f0a030", "核"], ["#fff0b0", "内核、固体（地球）"]],
  },
  bg: {
    title: "Вътре в скалистите планети (художествено, в разрез)",
    legend: [["#8a7a6a", "Кора (нарисувана по-дебела)"], ["#c4552a", "Мантия"], ["#f0a030", "Ядро"], ["#fff0b0", "Вътрешно ядро, твърдо (Земята)"]],
  },
};
const insideText = () => INSIDE_TEXT[lang] ?? INSIDE_TEXT.en;
EXHIBITS.innerinside = {
  note: "innerinsideNote",
  hideSolar: true,
  hideSun: true,
  label: () => insideText().title,
  place: () => sunPlace(new THREE.Vector3(0.38, 0.3, 1), 0.3),
  build(point, eye) {
    const group = new THREE.Group();
    group.position.copy(point);
    const unit = modelUnit(point, eye, IS_MOBILE ? 4.1 : 3.3, 26);
    group.scale.setScalar(unit);
    const gap = 0.5;
    let x = 0;
    const words = innerText();
    const marks = [];
    const planets = INNER_WORLDS.map((w, i) => {
      x += (i ? INNER_WORLDS[i - 1].r + gap : 0) + w.r;
      const { group: cut, body } = cutPlanet(INNER_NAME[w.id], INSIDE_LAYERS[w.id]);
      cut.scale.setScalar(w.r);
      cut.position.set(x, 0, 0);
      group.add(cut);
      const label = labelSprite(words.names[w.id]);
      label.center.set(0.5, i % 2 ? 3.4 : -2.2 / Math.max(w.r, 0.7));
      label.userData.always = true;
      marks.push(label);
      return { ...w, cut, body, label };
    });
    for (const p of planets) p.cut.position.x -= x / 2;
    const lamp = new THREE.DirectionalLight(0xffffff, 4.5);
    lamp.position.set(-6, 3.5, 7);
    group.add(lamp);
    group.userData = { planets, unit, legend: insideText().legend, extraMarks: [...marks] };
    return group;
  },
  step(model, t, now) {
    const d = model.userData;
    const world = new THREE.Vector3();
    for (const p of d.planets) {
      p.body.spin(now * (p.id === "venus" ? -0.01 : 0.04)); // the ground turns under the cut; Venus the other way, very slowly
      model.localToWorld(world.copy(p.cut.position));
      p.label.position.copy(world);
    }
  },
};

// ---- "The outer planets" step in 3D (outerplay.js): the four giants side by side with the Earth, a cut through each, and a year of the giants.
// NASA Planetary Fact Sheet (last updated 13 November 2026): diameters 142,984 (Jupiter), 120,536 (Saturn), 51,118 (Uranus), 49,528 km
// (Neptune) against 12,756 km (Earth); orbital periods 4,331, 10,747, 30,589 and 59,800 days; distances 778.5, 1,432, 2,867 and 4,515 million
// km (149.6 for the Earth). The rings are the same as in the map of the Solar System (saturnRings, thinRings).
const OUTER_TEXT = {
  en: {
    worlds: "The four giants and the Earth (artist's pictures)",
    flyby: "A year of the giants (artist's picture)",
    inside: "Inside the giants (artist's sketch, cut open)",
    worldsLegend: [["#d9b38c", "Jupiter: 142,984 km"], ["#e6d3a3", "Saturn: 120,536 km"], ["#9fe3e8", "Uranus: 51,118 km"], ["#4b70dd", "Neptune: 49,528 km"], ["#4a8fd0", "Earth: 12,756 km (in the circle)"]],
    flybyLegend: [["#ffffff", "1 second = 1 Earth year"], ["#d9b38c", "Jupiter: 1 year = 12 Earth years"], ["#e6d3a3", "Saturn: 29"], ["#9fe3e8", "Uranus: 84"], ["#4b70dd", "Neptune: 164"]],
    insideLegend: [["#e8d8b8", "Gas: hydrogen, helium"], ["#5f86d0", "Liquid hydrogen"], ["#a8b4cc", "Metallic hydrogen"], ["#c08a50", "Fuzzy core (Jupiter)"], ["#8a6a4a", "Core of rock and metal"], ["#3fc8d2", "Hot fluid: water, methane, ammonia"]],
    names: { jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptune: "Neptune", earth: "Earth" },
  },
  de: {
    worlds: "Die vier Riesen und die Erde (künstlerisch)",
    flyby: "Ein Jahr der Riesen (künstlerisch)",
    inside: "Im Innern der Riesen (Skizze, aufgeschnitten)",
    worldsLegend: [["#d9b38c", "Jupiter: 142.984 km"], ["#e6d3a3", "Saturn: 120.536 km"], ["#9fe3e8", "Uranus: 51.118 km"], ["#4b70dd", "Neptun: 49.528 km"], ["#4a8fd0", "Erde: 12.756 km (im Kreis)"]],
    flybyLegend: [["#ffffff", "1 Sekunde = 1 Erdjahr"], ["#d9b38c", "Jupiter: 1 Jahr = 12 Erdjahre"], ["#e6d3a3", "Saturn: 29"], ["#9fe3e8", "Uranus: 84"], ["#4b70dd", "Neptun: 164"]],
    insideLegend: [["#e8d8b8", "Gas: Wasserstoff, Helium"], ["#5f86d0", "Flüssiger Wasserstoff"], ["#a8b4cc", "Metallischer Wasserstoff"], ["#c08a50", "Verschwommener Kern (Jupiter)"], ["#8a6a4a", "Kern aus Gestein und Metall"], ["#3fc8d2", "Heiße Flüssigkeit: Wasser, Methan, Ammoniak"]],
    names: { jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptune: "Neptun", earth: "Erde" },
  },
  ja: {
    worlds: "4つの巨大惑星と地球（想像図）",
    flyby: "巨大惑星の1年（想像図）",
    inside: "巨大惑星の内部（スケッチ、断面）",
    worldsLegend: [["#d9b38c", "木星：142,984 km"], ["#e6d3a3", "土星：120,536 km"], ["#9fe3e8", "天王星：51,118 km"], ["#4b70dd", "海王星：49,528 km"], ["#4a8fd0", "地球：12,756 km（円の中）"]],
    flybyLegend: [["#ffffff", "1秒 = 地球の1年"], ["#d9b38c", "木星：1年 = 地球の12年"], ["#e6d3a3", "土星：29"], ["#9fe3e8", "天王星：84"], ["#4b70dd", "海王星：164"]],
    insideLegend: [["#e8d8b8", "ガス：水素、ヘリウム"], ["#5f86d0", "液体水素"], ["#a8b4cc", "金属水素"], ["#c08a50", "境界のぼやけた核（木星）"], ["#8a6a4a", "岩と金属の核"], ["#3fc8d2", "熱い流体：水、メタン、アンモニア"]],
    names: { jupiter: "木星", saturn: "土星", uranus: "天王星", neptune: "海王星", earth: "地球" },
  },
  bg: {
    worlds: "Четирите гиганта и Земята (художествено)",
    flyby: "Една година на гигантите (художествено)",
    inside: "Вътре в гигантите (скица, в разрез)",
    worldsLegend: [["#d9b38c", "Юпитер: 142 984 km"], ["#e6d3a3", "Сатурн: 120 536 km"], ["#9fe3e8", "Уран: 51 118 km"], ["#4b70dd", "Нептун: 49 528 km"], ["#4a8fd0", "Земята: 12 756 km (в кръга)"]],
    flybyLegend: [["#ffffff", "1 секунда = 1 земна година"], ["#d9b38c", "Юпитер: 1 година = 12 земни години"], ["#e6d3a3", "Сатурн: 29"], ["#9fe3e8", "Уран: 84"], ["#4b70dd", "Нептун: 164"]],
    insideLegend: [["#e8d8b8", "Газ: водород, хелий"], ["#5f86d0", "Течен водород"], ["#a8b4cc", "Металичен водород"], ["#c08a50", "Размито ядро (Юпитер)"], ["#8a6a4a", "Ядро от скали и метал"], ["#3fc8d2", "Гореща течност: вода, метан, амоняк"]],
    names: { jupiter: "Юпитер", saturn: "Сатурн", uranus: "Уран", neptune: "Нептун", earth: "Земята" },
  },
};
const outerText = () => OUTER_TEXT[lang] ?? OUTER_TEXT.en;
const OUTER_NAME = { jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptune: "Neptune", earth: "Earth" };
// radius relative to the Earth, the orbit (au = distance over 149.6 million km) and the year in days; reach: how far the rings stand out sideways
const OUTER_WORLDS = [
  { id: "jupiter", r: 142984 / 12756, au: 778.5 / 149.6, days: 4331, reach: 1 },
  { id: "saturn", r: 120536 / 12756, au: 1432 / 149.6, days: 10747, reach: 2.1, rings: true },
  { id: "uranus", r: 51118 / 12756, au: 2867 / 149.6, days: 30589, reach: 1.9, rings: "uranus" },
  { id: "neptune", r: 49528 / 12756, au: 4515 / 149.6, days: 59800, reach: 2.4, rings: "neptune" },
];
// a giant with its rings (the same as in the map), lit from lightAt
function giant(id, lightAt) {
  const body = realWorld(OUTER_NAME[id], lightAt);
  const w = OUTER_WORLDS.find((x) => x.id === id);
  if (w?.rings) {
    const thin = { uranus: URANUS_RINGS, neptune: NEPTUNE_RINGS }[w.rings];
    const rings = thin ? thinRings(1, thin) : saturnRings(1);
    rings.userData.material?.uniforms.uLightDir.value.copy(lightAt ?? new THREE.Vector3(-0.6, 0.35, 0.7)).normalize();
    body.mesh.add(rings);
    body.rings = rings;
  }
  return body;
}
EXHIBITS.outerworlds = {
  note: "outerworldsNote",
  hideSolar: true,
  hideSun: true,
  label: () => outerText().worlds,
  place: () => sunPlace(new THREE.Vector3(-0.25, -0.05, 1), 0.3), // not quite the view of the rocky planets: there a red star stands right behind the Earth
  build(point, eye) {
    const group = new THREE.Group();
    group.position.copy(point);
    const words = outerText();
    const gap = 1.6;
    const list = [...OUTER_WORLDS, { id: "earth", r: 1, reach: 1 }];
    let x = 0;
    const marks = [];
    const planets = list.map((w, i) => {
      x += (i ? list[i - 1].r * list[i - 1].reach + gap : 0) + w.r * w.reach;
      const body = w.id === "earth" ? realWorld("Earth", undefined, { air: false }) : giant(w.id); // without its air: so small, the glow of the air would hide it
      body.mesh.scale.setScalar(w.r);
      body.mesh.position.set(x, 0, 0);
      group.add(body.mesh);
      if (w.id === "earth") {
        // a thin circle round the Earth: true to scale it is only a few pixels wide and would be lost
        const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.85, 48), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
        body.mesh.add(ring);
        body.marker = ring;
      }
      const label = labelSprite(words.names[w.id]);
      label.center.set(0.5, i % 2 ? -0.4 : 1.4); // above the planet or below it, set off by its radius in step()
      label.userData.always = true; // staggered by hand, so the name-clearing must not hide them
      marks.push(label);
      return { ...w, body, label };
    });
    for (const p of planets) p.body.mesh.position.x -= x / 2;
    const half = x / 2 + 1;
    group.scale.setScalar(modelUnit(point, eye, half * (IS_MOBILE ? 1.15 : 1.05), 26));
    const lamp = new THREE.DirectionalLight(0xffffff, 4.5); // the Earth's maps are lit by the lights of the scene
    lamp.position.set(-6, 3.5, 7);
    group.add(lamp);
    group.userData = { planets, legend: words.worldsLegend, extraMarks: [...marks] };
    return group;
  },
  step(model, t, now) {
    const world = new THREE.Vector3();
    for (const p of model.userData.planets) {
      p.body.spin(now * (p.id === "uranus" ? -0.03 : 0.05)); // Uranus turns the other way (NASA: retrograde)
      p.body.marker?.quaternion.copy(p.body.mesh.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(camera.quaternion)); // the circle faces the camera
      model.localToWorld(world.copy(p.body.mesh.position));
      p.label.position.copy(world).add(new THREE.Vector3(0, (p.r * model.scale.x) * (model.userData.planets.indexOf(p) % 2 ? 1 : -1), 0));
    }
  },
};

// the inside of the giants: a sketch. NASA Science (facts of each planet, read in December 2026): Jupiter and Saturn are mostly hydrogen and
// helium; deeper down the hydrogen is pressed into a liquid, and further in (for Jupiter "perhaps halfway to the center") into liquid
// metallic hydrogen. Jupiter's core: Juno's data suggest a large core that is not solid but partly dissolved ("dilute" or "fuzzy"), with
// no clear edge. Saturn: a dense core of metals such as iron and nickel with rock around it, much smaller than Jupiter's. Uranus and Neptune:
// an air of hydrogen and helium with some methane over a hot dense fluid of water, methane and ammonia (80 % of the mass or more) over a
// small rocky core. NASA gives no sizes for the layers (apart from "perhaps halfway" for Jupiter), so the radii here are a sketch.
const OUTER_LAYERS = {
  jupiter: [{ r: 0.3, c: "fuzzy" }, { r: 0.5, c: "metalH" }, { r: 0.95, c: "liquidH" }, { r: 1, c: "gas" }],
  saturn: [{ r: 0.18, c: "rock" }, { r: 0.45, c: "metalH" }, { r: 0.95, c: "liquidH" }, { r: 1, c: "gas" }],
  uranus: [{ r: 0.25, c: "rock" }, { r: 0.8, c: "ice" }, { r: 1, c: "gas" }],
  neptune: [{ r: 0.25, c: "rock" }, { r: 0.8, c: "ice" }, { r: 1, c: "gas" }],
};
EXHIBITS.outerinside = {
  note: "outerinsideNote",
  hideSolar: true,
  hideSun: true,
  label: () => outerText().inside,
  place: () => sunPlace(new THREE.Vector3(0.38, 0.3, 1), 0.3),
  build(point, eye) {
    const group = new THREE.Group();
    group.position.copy(point);
    const words = outerText();
    const gap = 1.6;
    let x = 0;
    const marks = [];
    const planets = OUTER_WORLDS.map((w, i) => {
      x += (i ? OUTER_WORLDS[i - 1].r + gap : 0) + w.r;
      const { group: cut, body } = cutPlanet(OUTER_NAME[w.id], OUTER_LAYERS[w.id]);
      cut.scale.setScalar(w.r);
      cut.position.set(x, 0, 0);
      group.add(cut);
      const label = labelSprite(words.names[w.id]);
      label.center.set(0.5, i % 2 ? -0.4 : 1.4); // above the planet or below it, set off by its radius in step()
      label.userData.always = true;
      marks.push(label);
      return { ...w, cut, body, label };
    });
    for (const p of planets) p.cut.position.x -= x / 2;
    group.scale.setScalar(modelUnit(point, eye, (x / 2 + 1) * (IS_MOBILE ? 1.15 : 1.05), 26));
    const lamp = new THREE.DirectionalLight(0xffffff, 4.5);
    lamp.position.set(-6, 3.5, 7);
    group.add(lamp);
    group.userData = { planets, legend: words.insideLegend, extraMarks: [...marks] };
    return group;
  },
  step(model, t, now) {
    const world = new THREE.Vector3();
    for (const [i, p] of model.userData.planets.entries()) {
      p.body.spin(now * (p.id === "uranus" ? -0.03 : 0.05));
      model.localToWorld(world.copy(p.cut.position));
      p.label.position.copy(world).add(new THREE.Vector3(0, p.r * model.scale.x * (i % 2 ? 1 : -1), 0));
    }
  },
};

const OUTER_FLYBY_SPEED = 365.25; // days of the picture in one second: one Earth year
EXHIBITS.outerflyby = {
  note: "outerflybyNote",
  hideSolar: true,
  hideSun: true,
  label: () => outerText().flyby,
  place: () => sunPlace(new THREE.Vector3(0, 0.62, 0.78), 0.34),
  build(point, eye) {
    const group = new THREE.Group();
    const star = starSurface({ hot: 0xfff6d0, mid: 0xffc13d, cool: 0xf0a232, cells: 5.5, spots: 0.2 });
    star.scale.setScalar(0.14);
    const glow = corona(2.0, 1, 0xffd27a, 0x6a2c06);
    glow.scale.setScalar(0.28);
    const halo = starGlow(0xffc060, 1);
    group.add(star, glow, halo);
    group.position.copy(point);
    const unit = modelUnit(point, eye, IS_MOBILE ? 5.6 : 5.1, 26);
    group.scale.setScalar(unit);
    for (const layer of halo.children) layer.material.uniforms.uSize.value *= unit * 0.6;
    const words = outerText();
    const K = 0.15; // the orbits: the real distances (5.2, 9.6, 19.2 and 30.2 au) times 0.15
    const marks = [];
    const planets = OUTER_WORLDS.map((w, i) => {
      const radius = w.au * K;
      group.add(
        new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, k) => new THREE.Vector3(Math.cos((k / 128) * Math.PI * 2) * radius, 0, Math.sin((k / 128) * Math.PI * 2) * radius))),
          new THREE.LineBasicMaterial({ color: 0x8aa2c8, transparent: true, opacity: 0.3 })
        )
      );
      const body = giant(w.id);
      body.mesh.scale.setScalar(0.07 + 0.012 * w.r); // sizes much too large to be seen: not to scale
      group.add(body.mesh);
      const label = labelSprite(words.names[w.id]);
      label.center.set(0.5, -2.3);
      label.userData.always = true;
      marks.push(label);
      return { ...w, radius, body, label, phase: i * 1.9 };
    });
    group.userData = { star, glow, halo, planets, unit, legend: words.flybyLegend, extraMarks: [...marks] };
    return group;
  },
  step(model, t, now) {
    const d = model.userData;
    d.star.material.uniforms.uTime.value = now * 0.5;
    d.glow.material.uniforms.uTime.value = now;
    setEye(d.glow);
    const days = REDUCED_MOTION ? 800 : t * OUTER_FLYBY_SPEED;
    const world = new THREE.Vector3();
    for (const p of d.planets) {
      const angle = p.phase - (days / p.days) * Math.PI * 2; // the real orbital periods: Jupiter goes round almost 14 times while Neptune goes round once
      p.body.mesh.position.set(Math.cos(angle) * p.radius, 0, Math.sin(angle) * p.radius);
      p.body.spin(now * 0.15);
      const sun = p.body.mesh.position.clone().negate();
      p.body.light(sun);
      p.body.rings?.userData.material?.uniforms.uLightDir.value.copy(sun).normalize();
      model.localToWorld(world.copy(p.body.mesh.position));
      p.label.position.copy(world);
    }
  },
};

// ---- "Moons and dwarf planets" step in 3D (moonplay.js): moons and Mercury side by side, and the Moon that always shows the Earth one side.
// Sizes (NASA, read in December 2026): Moon mean radius 1,737.4 km (fact sheet), Europa about 3,100 km, Titan a radius of about 2,575 km,
// Ganymede about 5,260 km, Mercury 4,879 km. Maps: the same pictures as the moons of the map (textures/).
const MOON_TEXT = {
  en: {
    sizes: "Moons and Mercury side by side (artist's pictures)",
    lock: "The Moon always shows us the same side (artist's picture)",
    sizesLegend: [["#e8dcc8", "Europa: 3,100 km"], ["#c8c8c8", "Moon: 3,475 km"], ["#b5a8a0", "Mercury (a planet): 4,879 km"], ["#e0a850", "Titan: 5,150 km"], ["#b8a890", "Ganymede: 5,260 km"]],
    lockLegend: [["#c8c8c8", "One orbit = one turn: 27.3 days"], ["#ffffff", "Here: one orbit in 12 seconds"]],
    names: { moon: "Moon", europa: "Europa", mercury: "Mercury", titan: "Titan", ganymede: "Ganymede", earth: "Earth" },
    free: "▶ Without turning",
    locked: "▶ As it really is",
  },
  de: {
    sizes: "Monde und Merkur nebeneinander (künstlerisch)",
    lock: "Der Mond zeigt uns immer dieselbe Seite (künstlerisch)",
    sizesLegend: [["#e8dcc8", "Europa: 3.100 km"], ["#c8c8c8", "Mond: 3.475 km"], ["#b5a8a0", "Merkur (ein Planet): 4.879 km"], ["#e0a850", "Titan: 5.150 km"], ["#b8a890", "Ganymed: 5.260 km"]],
    lockLegend: [["#c8c8c8", "Ein Umlauf = eine Drehung: 27,3 Tage"], ["#ffffff", "Hier: ein Umlauf in 12 Sekunden"]],
    names: { moon: "Mond", europa: "Europa", mercury: "Merkur", titan: "Titan", ganymede: "Ganymed", earth: "Erde" },
    free: "▶ Ohne Drehung",
    locked: "▶ Wie in echt",
  },
  ja: {
    sizes: "衛星と水星を並べて（想像図）",
    lock: "月はいつも同じ面を見せる（想像図）",
    sizesLegend: [["#e8dcc8", "エウロパ：3,100 km"], ["#c8c8c8", "月：3,475 km"], ["#b5a8a0", "水星（惑星）：4,879 km"], ["#e0a850", "タイタン：5,150 km"], ["#b8a890", "ガニメデ：5,260 km"]],
    lockLegend: [["#c8c8c8", "公転1回 = 自転1回：27.3日"], ["#ffffff", "ここでは公転1回が12秒"]],
    names: { moon: "月", europa: "エウロパ", mercury: "水星", titan: "タイタン", ganymede: "ガニメデ", earth: "地球" },
    free: "▶ 自転なしの場合",
    locked: "▶ 本当の動き",
  },
  bg: {
    sizes: "Луни и Меркурий една до друга (художествено)",
    lock: "Луната винаги ни показва една и съща страна (художествено)",
    sizesLegend: [["#e8dcc8", "Европа: 3100 km"], ["#c8c8c8", "Луната: 3475 km"], ["#b5a8a0", "Меркурий (планета): 4879 km"], ["#e0a850", "Титан: 5150 km"], ["#b8a890", "Ганимед: 5260 km"]],
    lockLegend: [["#c8c8c8", "Една обиколка = едно завъртане: 27,3 дни"], ["#ffffff", "Тук: една обиколка за 12 секунди"]],
    names: { moon: "Луната", europa: "Европа", mercury: "Меркурий", titan: "Титан", ganymede: "Ганимед", earth: "Земята" },
    free: "▶ Без въртене",
    locked: "▶ Както е наистина",
  },
};
const moonText = () => MOON_TEXT[lang] ?? MOON_TEXT.en;
// a ball with the map of a moon, lit by the lamps of the scene
function mapBall(file) {
  const material = new THREE.MeshLambertMaterial({ color: 0xb4b4b4 });
  lateTexture(file, (texture, upload) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    material.map = texture;
    material.color.set(0xffffff);
    material.needsUpdate = true;
    upload();
  });
  return new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), material);
}
const MOON_SIZES = [
  { id: "europa", r: 1550, file: "textures/europa.jpg" },
  { id: "moon", r: 1737.4, file: "textures/moon.jpg" },
  { id: "mercury", r: 2439.5 },
  { id: "titan", r: 2575, file: "textures/titan.jpg" },
  { id: "ganymede", r: 2630, file: "textures/ganymede.jpg" },
];
EXHIBITS.moonsizes = {
  note: "moonsizesNote",
  hideSolar: true,
  hideSun: true,
  label: () => moonText().sizes,
  place: () => sunPlace(new THREE.Vector3(0.2, 0.1, 1), 0.3),
  build(point, eye) {
    const group = new THREE.Group();
    group.position.copy(point);
    const words = moonText();
    const gap = 0.45;
    let x = 0;
    const marks = [];
    const list = MOON_SIZES.map((w) => ({ ...w, r: w.r / 1737.4 })); // in Moon radii
    const bodies = list.map((w, i) => {
      x += (i ? list[i - 1].r + gap : 0) + w.r;
      const world = w.file ? null : realWorld("Mercury");
      const mesh = world ? world.mesh : mapBall(w.file);
      mesh.scale.setScalar(w.r);
      mesh.position.set(x, 0, 0);
      group.add(mesh);
      const label = labelSprite(words.names[w.id]);
      label.center.set(0.5, i % 2 ? -0.4 : 1.4);
      label.userData.always = true;
      marks.push(label);
      return { ...w, mesh, world, label };
    });
    for (const b of bodies) b.mesh.position.x -= x / 2;
    group.scale.setScalar(modelUnit(point, eye, (x / 2 + 0.5) * (IS_MOBILE ? 1.15 : 1.05), 26));
    const lamp = new THREE.DirectionalLight(0xffffff, 4.5);
    lamp.position.set(-6, 3.5, 7);
    group.add(lamp);
    group.userData = { bodies, legend: words.sizesLegend, extraMarks: [...marks] };
    return group;
  },
  step(model, t, now) {
    const world = new THREE.Vector3();
    for (const [i, b] of model.userData.bodies.entries()) {
      if (b.world) b.world.spin(now * 0.03);
      else b.mesh.rotation.y = now * 0.15;
      model.localToWorld(world.copy(b.mesh.position));
      b.label.position.copy(world).add(new THREE.Vector3(0, b.r * model.scale.x * (i % 2 ? 1 : -1), 0));
    }
  },
};

// the Moon round the Earth: it turns once per orbit, so the side with longitude 0 (the middle of its map, the near side) always faces the
// Earth (NASA, tidal locking; facingRotation as in the map). The button shows it without turning: then the far side comes into view.
// Sizes true to each other (Earth 6,371 km, Moon 1,737.4 km mean radius); the distance is not (really about 60 Earth radii).
const MOON_MONTH_SECONDS = 12;
EXHIBITS.moonlock = {
  note: "moonlockNote",
  hideSolar: true,
  hideSun: true,
  label: () => moonText().lock,
  place: () => sunPlace(new THREE.Vector3(0, 0.5, 1), 0.3),
  build(point, eye) {
    const group = new THREE.Group();
    group.position.copy(point);
    group.scale.setScalar(modelUnit(point, eye, IS_MOBILE ? 5.2 : 4.6, 26));
    const words = moonText();
    const earth = realWorld("Earth", new THREE.Vector3(-0.6, 0.35, 0.7));
    group.add(earth.mesh);
    const moon = mapBall("textures/moon.jpg");
    moon.scale.setScalar(1737.4 / 6371);
    group.add(moon);
    const R = 4;
    group.add(
      new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(Array.from({ length: 96 }, (_, k) => new THREE.Vector3(Math.cos((k / 96) * Math.PI * 2) * R, 0, Math.sin((k / 96) * Math.PI * 2) * R))),
        new THREE.LineBasicMaterial({ color: 0x8aa2c8, transparent: true, opacity: 0.35 })
      )
    );
    const lamp = new THREE.DirectionalLight(0xffffff, 3.2);
    lamp.position.set(-6, 5, 7);
    group.add(lamp, new THREE.AmbientLight(0xffffff, 0.35));
    const moonLabel = labelSprite(words.names.moon);
    moonLabel.center.set(0.5, -0.6);
    moonLabel.userData.always = true;
    const d = { earth, moon, R, locked: true, moonLabel };
    const button = {
      text: words.free,
      press() {
        d.locked = !d.locked;
        const b = document.getElementById("exhibit-button");
        if (b) b.textContent = d.locked ? words.free : words.locked;
      },
    };
    group.userData = { ...d, d, button, legend: words.lockLegend, extraMarks: [moonLabel] };
    return group;
  },
  step(model, t, now) {
    const d = model.userData.d;
    d.earth.spin(now * 0.05);
    const a = REDUCED_MOTION ? 0.8 : (t / MOON_MONTH_SECONDS) * Math.PI * 2;
    d.moon.position.set(Math.cos(a) * d.R, 0, Math.sin(a) * d.R);
    d.moon.rotation.y = d.locked ? facingRotation(a) : facingRotation(0); // without turning it keeps the direction it had at the start
    const world = new THREE.Vector3();
    model.localToWorld(world.copy(d.moon.position));
    d.moonLabel.position.copy(world);
  },
};

// ---- The Andromeda Galaxy and the Milky Way (the discovery "andromeda-collision", "view:andromeda")
// Andromeda's place from SIMBAD (M 31, ICRS, J2000: RA 00h 42m 44.3s, Dec +41 deg 16 min 07.5 s), 2.5 million light years away (NASA). The
// camera stays near the Earth and looks there, as at the Crab Nebula. A film of two acts, over and over, with the two galaxies of stars:
// first as NASA predicted in 2012 (they meet, swing apart, fall together again and merge into one big elliptical galaxy, after the NASA
// illustration series), then as the study with Hubble and Gaia found in 2025 (only a 50-50 chance of a collision within ten billion years;
// in the picture they pass each other and go on, how it ends is open; ESA/Hubble, heic2508). The cores follow drawn paths; the stars are
// moved by the pull of the two cores (test particles, a simple model, not a simulation of the real galaxies). Much enlarged and sped up.
const ANDROMEDA = { ra: (0 + 42 / 60 + 44.33 / 3600) * 15, dec: 41 + 16 / 60 + 7.5 / 3600, ly: 2.5e6 };
const GALAXY_STARS = IS_MOBILE ? 3500 : 7000;
const GALAXY_ACT = 24; // seconds per act
// the path of Andromeda as seen from the Milky Way (in the plane of the picture): [second, x, y]
const GALAXY_PATHS = [
  [[0, 6, 1.2], [4, 3.3, 0.9], [7, 0.4, 0.5], [9, -1.4, -0.7], [11, -2.1, -1.6], [13, -1.1, -1.7], [15, 0.3, -0.6], [17, 0.15, 0.05], [24, 0, 0]],
  [[0, 6, 1.2], [5, 3.2, 2.2], [8, 0.6, 3.0], [11, -2.2, 3.1], [16, -5.6, 2.6], [24, -9.5, 2.0]],
];
const GALAXY_MASS = [1, 1.3]; // the Milky Way, Andromeda (in the picture's units)
const GALAXY_SOFT = 0.3 * 0.3;
function galaxyPath(act, s) {
  const keys = GALAXY_PATHS[act];
  let i = 0;
  while (i < keys.length - 2 && s > keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  const p0 = keys[Math.max(0, i - 1)];
  const p3 = keys[Math.min(keys.length - 1, i + 2)];
  const u = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0])));
  // Catmull-Rom through the keys: a smooth path
  const cr = (k) => 0.5 * (2 * a[k] + (-p0[k] + b[k]) * u + (2 * p0[k] - 5 * a[k] + 4 * b[k] - p3[k]) * u * u + (-p0[k] + 3 * a[k] - 3 * b[k] + p3[k]) * u * u * u);
  return [cr(1), cr(2)];
}
// the two cores at a moment: the Milky Way and Andromeda round their common centre
function galaxyCores(act, s, out) {
  const [x, y] = galaxyPath(act, s);
  const k = GALAXY_MASS[1] / (GALAXY_MASS[0] + GALAXY_MASS[1]);
  out[0].set(-x * k, -y * k, 0);
  out[1].set(x * (1 - k), y * (1 - k), 0);
  return out;
}
function galaxyModel() {
  const n = GALAXY_STARS;
  const geometry = new THREE.BufferGeometry();
  const position = new Float32Array(n * 3);
  const color = new Float32Array(n * 3);
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(color, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: { uSize: { value: 1 }, uFade: { value: 1 } },
    vertexShader: `
      attribute vec3 color;
      uniform float uSize;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(uSize / -mv.z, 1.5, 6.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uFade;
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vColor * smoothstep(0.5, 0.0, d) * uFade, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, position, color, velocity: new Float32Array(n * 3), owner: new Uint8Array(n) };
}
// put the stars back on their two discs, each turning round its core with the speed of a circle (softened pull)
function galaxyReset(g, act) {
  const cores = galaxyCores(act, 0, [new THREE.Vector3(), new THREE.Vector3()]);
  const ahead = galaxyCores(act, 0.05, [new THREE.Vector3(), new THREE.Vector3()]);
  const tilt = [new THREE.Euler(1.1, 0.3, 0), new THREE.Euler(-0.5, 0.9, 0.4)]; // the discs tilted against each other
  const v = new THREE.Vector3();
  const p = new THREE.Vector3();
  const random = mulberry(act + 7);
  for (let i = 0; i < GALAXY_STARS; i++) {
    const own = i % 7 < 3 ? 0 : 1; // a few more stars for the bigger Andromeda
    g.owner[i] = own;
    const size = own ? 1.5 : 1.2;
    // more stars inside: a bulge and a disc with two arms
    const r = random() < 0.18 ? random() * 0.25 * size : (0.15 + random() ** 0.8 * 0.85) * size;
    const arm = Math.floor(random() * 2) * Math.PI + r * 3.2 + (random() - 0.5) * 0.7;
    const a = random() < 0.7 ? arm : random() * 2 * Math.PI;
    p.set(Math.cos(a) * r, (random() - 0.5) * 0.04 * size, Math.sin(a) * r).applyEuler(tilt[own]);
    const speed = Math.sqrt((GALAXY_MASS[own] * r * r) / (r * r + GALAXY_SOFT) ** 1.5);
    v.set(-Math.sin(a) * speed, 0, Math.cos(a) * speed).applyEuler(tilt[own]);
    v.add(ahead[own].clone().sub(cores[own]).multiplyScalar(1 / 0.05)); // and the motion of its galaxy
    p.add(cores[own]);
    g.position.set([p.x, p.y, p.z], i * 3);
    g.velocity.set([v.x, v.y, v.z], i * 3);
    const inner = Math.exp(-r / (0.3 * size));
    const base = own ? [0.62, 0.74, 1] : [1, 0.86, 0.66];
    for (let k = 0; k < 3; k++) g.color[i * 3 + k] = (0.25 + 0.6 * inner) * (base[k] * (1 - inner) + 1 * inner) * (0.6 + 0.4 * random());
  }
  g.points.geometry.attributes.color.needsUpdate = true;
  g.points.geometry.attributes.position.needsUpdate = true;
}
// a small seeded random generator, so every round of the film starts the same
function mulberry(seed) {
  let a = seed * 2654435761;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const GALAXY_DT = 1 / 60;
function galaxyAdvance(g, act, from, to) {
  const cores = [new THREE.Vector3(), new THREE.Vector3()];
  const pos = g.position;
  const vel = g.velocity;
  let s = from;
  for (; s + GALAXY_DT <= to; s += GALAXY_DT) {
    galaxyCores(act, s + GALAXY_DT / 2, cores);
    for (let i = 0; i < GALAXY_STARS * 3; i += 3) {
      let ax = 0, ay = 0, az = 0;
      for (let c = 0; c < 2; c++) {
        const dx = cores[c].x - pos[i], dy = cores[c].y - pos[i + 1], dz = cores[c].z - pos[i + 2];
        const d2 = dx * dx + dy * dy + dz * dz + GALAXY_SOFT;
        const f = GALAXY_MASS[c] / (d2 * Math.sqrt(d2));
        ax += dx * f; ay += dy * f; az += dz * f;
      }
      vel[i] += ax * GALAXY_DT; vel[i + 1] += ay * GALAXY_DT; vel[i + 2] += az * GALAXY_DT;
      pos[i] += vel[i] * GALAXY_DT; pos[i + 1] += vel[i + 1] * GALAXY_DT; pos[i + 2] += vel[i + 2] * GALAXY_DT;
    }
  }
  g.points.geometry.attributes.position.needsUpdate = true;
  return s;
}
const ANDROMEDA_ACTS = {
  en: ["NASA 2012: a collision", "ESA/Hubble 2025: or they pass by"],
  de: ["NASA 2012: ein Zusammenstoß", "ESA/Hubble 2025: oder ein Vorbeiflug"],
  ja: ["NASA 2012年：衝突", "ESA/ハッブル 2025年：すれ違うかも"],
  bg: ["NASA 2012: сблъсък", "ESA/Хъбъл 2025: или се разминават"],
};
EXHIBITS.andromeda = {
  note: "andromedaNote",
  label: () => `Andromeda · ${fmt(2.5, 1)} ${({ de: "Mio. Lichtjahre", ja: "百万光年", bg: "млн. светлинни години" })[lang] ?? "million light years"}`,
  place() {
    const point = skyPoint(ANDROMEDA);
    return { point, eye: skyEye(point) };
  },
  build(point, eye) {
    const group = new THREE.Group();
    const stars = galaxyModel();
    const glows = [starGlow(0xffe6b0, 1), starGlow(0xd6e4ff, 1)];
    group.add(stars.points, ...glows);
    group.position.copy(point);
    const unit = modelUnit(point, eye, 4, 34);
    group.scale.setScalar(unit);
    group.lookAt(eye);
    group.rotateX(-0.45); // the plane of the paths a little tilted
    for (const glow of glows) for (const layer of glow.children) layer.material.uniforms.uSize.value *= unit * 1.4;
    stars.points.material.uniforms.uSize.value = point.distanceTo(eye) * (IS_MOBILE ? 2 : 2.5); // a point of a few pixels
    const acts = (ANDROMEDA_ACTS[lang] ?? ANDROMEDA_ACTS.en).map((text) => {
      const label = labelSprite(text);
      label.position.copy(point);
      label.center.set(0.5, 7.5);
      label.visible = false;
      return label;
    });
    // which is which, as long as they are apart
    const names = (({ de: ["Milchstraße (wir)", "Andromeda"], ja: ["天の川銀河（私たち）", "アンドロメダ"], bg: ["Млечният път (ние)", "Андромеда"] })[lang] ?? ["Milky Way (us)", "Andromeda"]).map((text) => {
      const mark = labelSprite(text);
      mark.center.set(0.5, 2.6);
      return mark;
    });
    // seen from outside both galaxies there is no band of the Milky Way across the sky: it is veiled (step), and far off other
    // galaxies show as small faint smudges (placed freely)
    const random = mulberry(31);
    const far = Array.from({ length: IS_MOBILE ? 60 : 130 }, () => {
      const smudge = glowSprite(random() < 0.5 ? 0xffdcb8 : 0xc4d4ff, 1, 0);
      smudge.position.set((random() - 0.5) * 34, (random() - 0.5) * 34, -12 - random() * 8);
      const wide = 0.08 + random() ** 3 * 0.55;
      smudge.scale.set(wide, wide * (0.25 + random() * 0.6), 1);
      smudge.material.rotation = random() * Math.PI;
      smudge.userData.light = 0.25 + random() * 0.45;
      group.add(smudge);
      return smudge;
    });
    group.traverse((o) => (o.renderOrder = 2)); // drawn after the veil
    for (const mark of [...acts, ...names]) mark.renderOrder = 3;
    group.userData = { stars, glows, far, out: 0, from: { point: point.clone(), eye: eye.clone() }, acts, names, extraMarks: [...acts, ...names], act: -1, sim: 0 };
    return group;
  },
  step(model, t) {
    const u = model.userData;
    // on arrival: out of our galaxy. The camera draws back while its sky goes dark; on leaving, the veil lifts by itself
    // The veil holds as long as the picture is there, also while the camera moves: the pull-back is a flight itself, and a veil that
    // waits for the camera to stand still lifts in the middle of it.
    skyVeil(0.999, 3); // all but black: even a little light left shows the band of the Milky Way
    if (!u.drawn && !flight && !pathJump && t > 0) {
      u.drawn = true;
      const { point, eye } = u.from;
      if (!REDUCED_MOTION) flyToView({ position: eye.clone().sub(point).multiplyScalar(1.3).add(point), target: point.clone() }, 3500);
    }
    u.out = THREE.MathUtils.clamp(u.out + (u.drawn ? 0.004 : -0.05), 0, 1);
    for (const smudge of u.far) smudge.material.opacity = smudge.userData.light * u.out;
    const f = REDUCED_MOTION ? 12 : t % (2 * GALAXY_ACT);
    const act = REDUCED_MOTION ? 0 : Math.floor(f / GALAXY_ACT);
    const s = f - act * GALAXY_ACT;
    if (act !== u.act || s < u.sim) {
      u.act = act;
      u.sim = 0;
      galaxyReset(u.stars, act);
    }
    // catch up with the film, at most two seconds of it per frame (after a reset, with REDUCED_MOTION all at once)
    u.sim = galaxyAdvance(u.stars, act, u.sim, Math.min(s, u.sim + (REDUCED_MOTION ? 99 : 2)));
    const cores = galaxyCores(act, u.sim, [new THREE.Vector3(), new THREE.Vector3()]);
    u.glows[0].position.copy(cores[0]);
    u.glows[1].position.copy(cores[1]);
    // each act dissolves into the dark and the next one rises out of it: no jump back to the start
    const fade = REDUCED_MOTION ? 1 : THREE.MathUtils.smoothstep(s, 0, 2.5) * (1 - THREE.MathUtils.smoothstep(s, GALAXY_ACT - 3, GALAXY_ACT - 0.1));
    u.stars.points.material.uniforms.uFade.value = fade;
    for (const glow of u.glows) for (const [i, layer] of glow.children.entries()) layer.material.uniforms.uOpacity.value = (i === 0 ? 0.5 : 0.15) * fade;
    const apart = cores[0].distanceTo(cores[1]) > 2.4 && fade > 0.7;
    model.updateMatrixWorld();
    for (const [i, mark] of u.names.entries()) {
      mark.visible = apart;
      mark.position.copy(cores[i]).applyMatrix4(model.matrixWorld);
    }
    // the acts fade in and out at their start and end
    for (const [i, label] of u.acts.entries()) label.visible = i === act && s > 0.5 && s < GALAXY_ACT - 0.5;
  },
};

// ---- The Pale Blue Dot (the discovery "pale-blue-dot", "view:paleblue")
// Voyager 1 on 14 February 1990, where the JPL data of the map (orbits.json) put it that day: about 40.6 AU, 6.1 billion km from the Sun
// (NASA: about 6 billion km). The camera looks over its shoulder back to the Sun, as its camera did for the family portrait. Grainy beams of
// sunlight fan out from the Sun, and in one of them the Earth is a tiny, softly blue speck (NASA: "a bright speck within the sunbeam"), at
// its place of that day in the map. Voyager 1 is a simple model, far too big; the distances are those of the squeezed map, not to scale.
const PALE_BLUE_JD = 2447936.5; // 14 February 1990
const PALE_BLUE_BEAM_FRAGMENT = `
  uniform vec2 uEarth;
  uniform float uOn;
  uniform float uTime;
  varying vec2 vXY;
  float band(float a, float c, float w) {
    float d = abs(mod(a - c + 3.14159265, 6.2831853) - 3.14159265);
    return exp(-(d * d) / (w * w));
  }
  void main() {
    float r = length(vXY);
    float a = atan(vXY.y, vXY.x);
    float e = atan(uEarth.y, uEarth.x);
    // a few beams, one of them through the Earth
    float beams = 1.0 * band(a, e, 0.035) + 0.7 * band(a, e + 0.55, 0.05) + 0.55 * band(a, e - 0.95, 0.03)
                + 0.45 * band(a, e + 1.7, 0.06) + 0.35 * band(a, e - 2.4, 0.045) + 0.3 * band(a, e + 2.7, 0.03);
    float reach = smoothstep(0.0, 0.08, r) * exp(-r * 0.75);
    float grain = 0.55 + 0.45 * fract(sin(dot(floor(gl_FragCoord.xy * 0.5) + floor(uTime * 8.0), vec2(12.9898, 78.233))) * 43758.5453);
    float glare = exp(-r * 12.0) * 0.8 + exp(-r * 3.0) * 0.12;
    vec3 col = vec3(1.0, 0.9, 0.78) * (beams * reach * 0.55 * grain + glare);
    col *= 1.0 - smoothstep(0.3, 0.97, r);   // the beams fade out long before the edge of their sheet
    gl_FragColor = vec4(col * uOn, 1.0);
  }`;
// Materials for the spacecraft, made in the browser: crinkled gold foil (the insulating blankets), solar cells, and a small picture of
// space with a bright Sun for the metal to reflect (without it, metal looks dull grey in the dark). Made once, shared.
let probeLook = null;
function probeMaterials() {
  if (probeLook) return probeLook;
  const canvasTexture = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const random = mulberry(1977);
  // crinkled foil: many small facets of slightly different brightness
  const foilMap = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = "#b8862e";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `hsl(${38 + random() * 8}, ${60 + random() * 25}%, ${40 + random() * 45}%)`;
      g.beginPath();
      const x = random() * w;
      const y = random() * h;
      const r = 4 + random() * 14;
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) g.lineTo(x + (random() - 0.5) * r * 2, y + (random() - 0.5) * r * 2);
      g.fill();
    }
  });
  // solar cells: many small, nearly black blue cells with a faint sheen, thin silver lines between them, every few rows a wider bar
  const cellMap = canvasTexture(1024, 256, (g, w, h) => {
    g.fillStyle = "#8a8f98";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      for (let x = 0; x < w; x += 6) {
        const l = 9 + random() * 7;
        g.fillStyle = `hsl(${224 + random() * 10}, 60%, ${l}%)`;
        g.fillRect(x + 0.6, y + 0.6, 4.8, 6.8);
        g.fillStyle = "rgba(160, 180, 220, 0.25)";
        g.fillRect(x + 0.6, y + 3.6, 4.8, 0.5); // the fine contact line across each cell
      }
      if (y % 32 === 24) {
        g.fillStyle = "#b9bdc4";
        g.fillRect(0, y + 7, w, 1); // a bar between groups of rows
      }
    }
  });
  // what the metal reflects: black space, a few stars, the bright Sun
  const sky = canvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = "#020306";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) {
      g.fillStyle = `rgba(255, 255, 255, ${0.3 + random() * 0.7})`;
      g.fillRect(random() * w, random() * h, 1, 1);
    }
    const sun = g.createRadialGradient(w * 0.25, h * 0.45, 0, w * 0.25, h * 0.45, 60);
    sun.addColorStop(0, "rgba(255, 250, 235, 1)");
    sun.addColorStop(0.15, "rgba(255, 235, 200, 0.8)");
    sun.addColorStop(1, "rgba(255, 220, 170, 0)");
    g.fillStyle = sun;
    g.fillRect(0, 0, w, h);
  });
  sky.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(sky).texture;
  pmrem.dispose();
  const std = (o) => new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: 1.2, ...o });
  probeLook = {
    env, // what the metal reflects, for models with materials of their own
    foil: std({ map: foilMap, color: 0xffffff, metalness: 0.6, roughness: 0.38, envMapIntensity: 2.2, emissive: 0x2a1c06 }), // a faint glow of its own: seen against the Sun it would be black
    white: std({ color: 0xf2f1ec, metalness: 0.05, roughness: 0.45, side: THREE.DoubleSide }),
    alu: std({ color: 0xc4c8ce, metalness: 0.9, roughness: 0.3 }),
    dark: std({ color: 0x2c2d30, metalness: 0.5, roughness: 0.55 }),
    cells: std({ map: cellMap, color: 0xffffff, metalness: 0.4, roughness: 0.22, envMapIntensity: 1.8 }), // glass over the cells: a sheen
    gold: std({ color: 0xffd27a, metalness: 1, roughness: 0.18 }),
  };
  return probeLook;
}
function voyagerModel() {
  const craft = new THREE.Group();
  const looks = probeMaterials();
  const env = clipperEnv(); // soft bright shapes for the metal to mirror
  const [alu, dark] = [looks.alu, looks.dark].map((m) => Object.assign(m.clone(), { envMap: env, envMapIntensity: 1.6 }));
  const canvasMap = (size, draw) => {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    draw(c.getContext("2d"), size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const crinkle = looks.foil.map.clone();
  crinkle.repeat.set(4, 1);
  crinkle.needsUpdate = true;
  const foil = Object.assign(looks.foil.clone(), { map: crinkle, bumpMap: crinkle, bumpScale: 5, envMap: env, metalness: 0.8, roughness: 0.28 });
  // the dish: white panels with fine seams and rivets
  const panels = canvasMap(1024, (g, w) => {
    g.fillStyle = "#e9e7e0";
    g.fillRect(0, 0, w, w);
    const random = mulberry(37);
    for (let x = 0; x < w; x += 64) for (let y = 0; y < w; y += 170) {
      g.fillStyle = `rgba(150, 140, 120, ${random() * 0.14})`;
      g.fillRect(x, y, 64, 170);
      g.fillStyle = "#8d8b84";
      g.fillRect(x, y, 2, 170);
      g.fillRect(x, y, 64, 2);
      for (let k = 8; k < 64; k += 12) g.fillRect(x + k, y + 6, 3, 3);
    }
  });
  const white = new THREE.MeshPhysicalMaterial({ map: panels, bumpMap: panels, bumpScale: 1.5, metalness: 0.25, roughness: 0.35, clearcoat: 0.6, envMap: env, envMapIntensity: 1.3, side: THREE.DoubleSide });
  // the golden record: grooves, a polished surface
  const grooves = canvasMap(512, (g, w) => {
    g.fillStyle = "#e0b455";
    g.fillRect(0, 0, w, w);
    for (let r = 50; r < w / 2 - 8; r += 4) {
      g.strokeStyle = r % 12 === 2 ? "#fff0bd" : "#a87a28";
      g.beginPath();
      g.arc(w / 2, w / 2, r, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = "#8a6420";
    g.beginPath();
    g.arc(w / 2, w / 2, 9, 0, Math.PI * 2);
    g.fill();
  });
  const gold = new THREE.MeshPhysicalMaterial({ map: grooves, metalness: 1, roughness: 0.14, clearcoat: 1, envMap: env, envMapIntensity: 2.2 });
  // the dish (3.7 m wide), its hollow facing +y, towards the Earth, with ribs behind it
  const profile = [];
  for (let i = 0; i <= 16; i++) {
    const x = (i / 16) * 1.85;
    profile.push(new THREE.Vector2(x, 0.12 * x * x));
  }
  const dish = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), white);
  dish.position.y = 0.45;
  const ribs = new THREE.Group();
  for (let k = 0; k < 12; k++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.03, 0.03), alu);
    const a = (k / 12) * Math.PI * 2;
    rib.position.set(Math.cos(a) * 0.9, 0.5, Math.sin(a) * 0.9);
    rib.rotation.y = -a;
    rib.rotation.z = 0.1;
    ribs.add(rib);
  }
  // the feed on its three legs
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.25, 12), alu);
  feed.position.y = 1.35;
  const legs = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const from = new THREE.Vector3(Math.cos(a) * 0.7, 0.55, Math.sin(a) * 0.7);
    const to = new THREE.Vector3(0, 1.3, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, from.distanceTo(to), 4), alu);
    leg.position.copy(from).add(to).multiplyScalar(0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    legs.add(leg);
  }
  // the ten sided body under the dish in its gold blankets, the golden record on its side
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.45, 10), foil);
  bus.position.y = 0.15;
  const record = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 32), gold);
  record.rotation.z = Math.PI / 2;
  record.position.set(0.88, 0.15, 0.1);
  // the boom with the three power sources (with their fins), the long thin boom of the magnetometer, the boom with the cameras
  const rtgBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), alu);
  rtgBoom.rotation.z = Math.PI / 2;
  rtgBoom.position.set(-1.9, 0, 0);
  const rtgs = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const rtg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.5, 12), dark);
    rtg.rotation.z = Math.PI / 2;
    rtg.position.set(-1.6 - i * 0.55, 0, 0);
    for (let k = 0; k < 6; k++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.48, 0.16), dark);
      const a = (k / 6) * Math.PI * 2;
      fin.position.set(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2);
      fin.rotation.y = -a;
      rtg.add(fin);
    }
    rtgs.add(rtg);
  }
  const magBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 13, 4), alu);
  magBoom.rotation.x = Math.PI / 2;
  magBoom.position.set(0.2, -0.1, -6.5);
  const sciBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 6), alu);
  sciBoom.rotation.z = Math.PI / 2;
  sciBoom.position.set(1.9, 0, 0);
  const platform = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.4), foil);
  platform.position.set(3.1, 0.1, 0);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 16), dark);
  lens.position.set(3.1, 0.35, 0.1);
  const lens2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 16), alu);
  lens2.position.set(3.25, 0.32, -0.1);
  craft.add(dish, ribs, feed, legs, bus, record, rtgBoom, rtgs, magBoom, sciBoom, platform, lens, lens2);
  // finer parts: the rim of the dish, the seams and shutters of the body, little thrusters, the lattice of the booms, the glass of the cameras
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    craft.add(mesh);
    return mesh;
  };
  add(new THREE.TorusGeometry(1.85, 0.025, 8, 96), alu, 0, 0.86, 0).rotation.x = Math.PI / 2;
  for (const y of [-0.075, 0.375]) add(new THREE.TorusGeometry(0.9, 0.022, 6, 10), alu, 0, y, 0).rotation.x = Math.PI / 2;
  for (let k = 0; k < 10; k++) {
    const a = ((k + 0.5) / 10) * Math.PI * 2;
    const face = new THREE.Group();
    face.position.set(Math.sin(a) * 0.865, 0.15, Math.cos(a) * 0.865);
    face.rotation.y = a;
    if (k % 3 === 0) for (let l = 0; l < 6; l++) face.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.035, 0.03), alu).translateY(-0.13 + l * 0.052));
    else face.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.035), k % 3 === 1 ? dark : foil));
    craft.add(face);
    if (k % 3 === 1) add(new THREE.CylinderGeometry(0.02, 0.055, 0.11, 10, 1, true), dark, Math.sin(a) * 0.75, -0.15, Math.cos(a) * 0.75);
  }
  for (let i = 0; i < 12; i++) {
    for (const [from, step] of [[-0.9, -0.17], [0.9, 0.17]]) add(new THREE.TorusGeometry(0.07, 0.008, 4, 3), alu, from + step * i, 0, 0).rotation.y = Math.PI / 2;
  }
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x081020, metalness: 0.9, roughness: 0.03, clearcoat: 1, envMap: env, envMapIntensity: 3 });
  add(new THREE.SphereGeometry(0.07, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass, 3.1, 0.6, 0.1).scale.y = 0.35;
  add(new THREE.SphereGeometry(0.042, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass, 3.25, 0.5, -0.1).scale.y = 0.35;
  return { craft, lens };
}
// the shutter of a camera: a short dark blink, then a flash that fades, and the corners of a view finder
function takePicture() {
  document.getElementById("shutter")?.remove();
  shutterClick();
  const box = document.createElement("div");
  box.id = "shutter";
  box.innerHTML = "<i></i><i></i><i></i><i></i>";
  document.body.append(box);
  setTimeout(() => box.remove(), 1700);
}
// the click of the shutter: two short bursts of noise, made here (no recording); silent with the sound switched off
let shutterAudio = null;
function shutterClick() {
  if (!autoVoice() || !navigator.userActivation?.hasBeenActive || !window.AudioContext) return;
  shutterAudio ??= new AudioContext();
  const a = shutterAudio, noise = a.createBuffer(1, a.sampleRate * 0.03, a.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.18));
  for (const when of [0, 0.09]) {
    const source = a.createBufferSource();
    source.buffer = noise;
    source.connect(a.destination);
    source.start(a.currentTime + when);
  }
}
EXHIBITS.paleblue = {
  note: "paleblueNote",
  hideSolar: true, // far out the planets and orbits of the map would only clutter
  label: () => `Voyager 1 · ${new Date(Date.UTC(1990, 1, 14)).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}`,
  place() {
    const row = ORBITS.spacecraft.find((s) => s.name === "Voyager 1").path;
    const at = row.reduce((a, b) => (Math.abs(b[0] - PALE_BLUE_JD) < Math.abs(a[0] - PALE_BLUE_JD) ? b : a));
    solar.group.updateMatrixWorld();
    const craft = solar.group.localToWorld(mapEcliptic({ x: at[1], y: at[2], z: at[3] }, new THREE.Vector3()));
    const sun = solar.group.getWorldPosition(new THREE.Vector3());
    const away = craft.clone().sub(sun).normalize();
    const side = away.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const up = side.clone().cross(away).normalize();
    const eye = craft.clone().addScaledVector(away, 0.075).addScaledVector(side, -0.018).addScaledVector(up, 0.012);
    this.craftAt = craft;
    return { point: craft.clone().lerp(sun, 0.35), eye };
  },
  build(point, eye) {
    const group = new THREE.Group(); // at the origin of the map: its parts are placed in map coordinates
    const sun = solar.group.getWorldPosition(new THREE.Vector3());
    const { craft } = voyagerModel();
    craft.position.copy(this.craftAt);
    craft.scale.setScalar(0.0035);
    craft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), sun.clone().sub(this.craftAt).normalize()); // the dish towards home
    craft.rotateY(0.9);
    // the Earth on that day, where the map puts it
    const earth = solar.group.localToWorld(mapEcliptic(planetPosition(ORBITS.planets["EM Bary"], PALE_BLUE_JD), new THREE.Vector3()));
    const dot = starGlow(0x8fbcff, 0.032);
    dot.position.copy(earth);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.028, 0.031, 48),
      new THREE.MeshBasicMaterial({ color: 0x9cc4ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    ring.position.copy(earth);
    ring.lookAt(eye);
    ring.scale.setScalar(earth.distanceTo(eye) / 2);
    // the sheet with the beams: at the Sun, facing the camera, wide enough to fill the view
    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: { uEarth: { value: new THREE.Vector2(1, 0) }, uOn: { value: 0 }, uTime: { value: 0 } },
        vertexShader: `varying vec2 vXY; void main() { vXY = position.xy * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: PALE_BLUE_BEAM_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const reach = sun.distanceTo(eye) * 1.6;
    sheet.position.copy(sun);
    sheet.lookAt(eye);
    sheet.scale.setScalar(reach);
    sheet.updateMatrixWorld();
    const e = sheet.worldToLocal(earth.clone());
    sheet.material.uniforms.uEarth.value.set(e.x, e.y);
    // the light of the Sun on Voyager (the light of the map belongs to its Solar System, which is hidden here)
    const light = new THREE.DirectionalLight(0xfff4e0, 2.2);
    light.position.copy(sun);
    light.target = craft;
    group.add(sheet, dot, ring, craft, light);
    const label = labelSprite(({ de: "Erde", ja: "地球", bg: "Земята" })[lang] ?? "Earth");
    label.position.copy(earth);
    label.center.set(0.5, -1.6);
    label.visible = false;
    // behind the button: the dot seen from close by, the Earth of the map with its clouds and air
    const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), earthMaterial());
    globe.position.copy(earth);
    globe.scale.setScalar(0.0045);
    const toSun = sun.clone().sub(earth).normalize();
    const side = toSun.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const from = toSun.clone().multiplyScalar(0.6).addScaledVector(side, 0.8).add(new THREE.Vector3(0, 0.2, 0)).normalize();
    globe.material.uniforms.uLightDir.value.copy(toSun);
    addClouds(globe, 1);
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(ATMOSPHERE_RATIO, 64, 48), new THREE.ShaderMaterial({ uniforms: { uLightDir: globe.material.uniforms.uLightDir }, vertexShader: ATMOSPHERE_VERTEX, fragmentShader: ATMOSPHERE_FRAGMENT, side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })));
    globe.visible = false;
    group.add(globe);
    const words = ({ de: ["▶ Zum blauen Punkt fliegen", "◀ Zurück zu Voyager"], ja: ["▶ 青い点へ飛ぶ", "◀ ボイジャーに戻る"], bg: ["▶ Полет до синята точка", "◀ Обратно към Вояджър"] })[lang] ?? ["▶ Fly to the blue dot", "◀ Back to Voyager"];
    const button = toggleButton(group, words[0], words[1], (going) => {
      controls.minDistance = going ? 0.006 : 0.02;
      const far = 0.0045 * (camera.aspect < 0.9 ? 7.5 : 4.5);
      flyToView(going ? { position: earth.clone().addScaledVector(from, far), target: earth.clone() } : { position: eye.clone(), target: point.clone() }, 5000);
    });
    const across = craft.position.clone().sub(sun).normalize().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const other = eye.clone().addScaledVector(across, 0.036); // the mirror of where we stand
    group.userData = { other, point: point.clone(), sheet, dot, ring, label, globe, button, on: null, off: null, near: 0.001, extraMarks: [label] };
    return group;
  },
  // the beams come up first, then the Earth: the speck brightens a little, a ring round it and its name show where it is
  step(model, t, now) {
    if (!model.userData.shot && !flight && t > 7) {
      model.userData.shot = true;
      model.userData.shotAt = t;
      if (!REDUCED_MOTION) {
        takePicture();
        setTimeout(takePicture, 500);
      }
    }
    const d = model.userData;
    if (d.shot && !d.dolly && t > d.shotAt + 6 && !flight && (d.on === null || d.off !== null)) {
      d.dolly = true;
      if (!REDUCED_MOTION) flyToView({ position: d.other.clone(), target: d.point.clone() }, 18000);
    }
    const { sheet, dot, ring, label } = model.userData;
    const S = THREE.MathUtils.smoothstep;
    sheet.material.uniforms.uOn.value = S(t, 0.5, 4);
    sheet.material.uniforms.uTime.value = REDUCED_MOTION ? 0 : now;
    const show = S(t, 5, 8);
    for (const [i, layer] of dot.children.entries()) layer.material.uniforms.uOpacity.value = (i === 0 ? 1 : 0.45) * (0.5 + 0.5 * show);
    ring.material.opacity = show * (0.55 + 0.3 * Math.sin(now * 1.5));
    label.visible = show > 0.5;
    // near the dot it turns into the Earth
    const { globe } = model.userData;
    const distance = camera.position.distanceTo(globe.position);
    const near = 1 - S(distance, 0.06, 0.22);
    globe.visible = distance < 0.2;
    if (!globe.visible) return;
    globe.rotation.y = REDUCED_MOTION ? 0 : now * 0.08;
    const drift = REDUCED_MOTION ? 0 : now * 0.012;
    globe.children[0].rotation.y = drift;
    globe.material.uniforms.uCloudRot.value = drift;
    for (const layer of dot.children) layer.material.uniforms.uOpacity.value *= 1 - near;
    ring.material.opacity *= 1 - near;
    label.visible = label.visible && near < 0.9;
    sheet.material.uniforms.uOn.value *= 1 - 0.8 * near;
  },
};

// A disc of gas and dust round a young star, as a volume: a flat ellipsoid (the mesh scaled by uSize: radius, half thickness), dense in a ring
// from uIn to uOut (in the units of the model), thin in the gap inside, ragged with noise, turning faster inside (uTime), lit by its star
// (brighter near it). Its light is added to the sky.
const BIRTH_DISC_FRAGMENT = `
  uniform float uTime;
  uniform vec2 uSize;
  uniform float uIn;
  uniform float uOut;
  uniform float uGap;   // how much faint gas is left in the gap (0 to 1)
  ${VOLUME_RAY_GLSL}
  ${NOISE_GLSL}
  void main() {
    vec3 ro, rd;
    float t0, t1;
    if (!volumeRay(ro, rd, t0, t1)) discard;
    const int STEPS = ${VOLUME_STEPS};
    float dt = (t1 - t0) / float(STEPS);
    float t = t0 + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 col = vec3(0.0);
    for (int i = 0; i < STEPS; i++) {
      vec3 q = ro + rd * t;
      float R = length(q.xz) * uSize.x;
      float h = q.y * uSize.y;
      // inner parts go round faster; so that the pattern does not wind up for ever, two copies that are each turned for at most 40 s
      // are blended (each fades out before it gets too wound and starts again)
      float spin = 0.6 / pow(max(R, 1.0), 1.5);
      float a0 = atan(q.z, q.x);
      float p1 = mod(uTime, 40.0);
      float p2 = mod(uTime + 20.0, 40.0);
      float w1 = 1.0 - abs(p1 / 20.0 - 1.0);
      vec3 w = vec3(cos(a0 + spin * p1) * R, h * 3.0, sin(a0 + spin * p1) * R);
      vec3 v = vec3(cos(a0 + spin * p2) * R, h * 3.0, sin(a0 + spin * p2) * R) + 17.0;
      float n1 = 0.55 * noise(w * 0.45) + 0.3 * noise(w * 1.1 + 5.0) + 0.15 * noise(w * 2.6 + 9.0);
      float n2 = 0.55 * noise(v * 0.45) + 0.3 * noise(v * 1.1 + 5.0) + 0.15 * noise(v * 2.6 + 9.0);
      float n = mix(n2, n1, w1);
      float ring = smoothstep(uIn - 1.0, uIn + 0.8, R) * (1.0 - smoothstep(uOut - 3.0, uOut, R));
      float gap = uGap * smoothstep(1.2, 2.5, R) * (1.0 - smoothstep(uIn - 1.0, uIn, R));
      float thick = 0.12 + 0.05 * R;             // the disc flares outwards
      float d = (ring + gap) * exp(-(h * h) / (thick * thick)) * smoothstep(0.25, 0.75, n);
      float light = 3.2 / (0.6 + R * 0.35);      // the star lights the dust, less further out
      vec3 c = mix(vec3(1.0, 0.55, 0.24), vec3(0.7, 0.24, 0.1), smoothstep(uIn, uOut, R));
      col += c * d * light * dt * uSize.x * 0.075;
      t += dt;
    }
    gl_FragColor = vec4(1.0 - exp(-col * 1.4), 1.0);
  }`;

// ---- PDS 70 and its planets being born (the discovery "pds-70-b", "view:pds70")
// Its place from SIMBAD (ICRS, J2000: RA 14h 08m 10.15s, Dec -41 deg 23 min 52.6 s; parallax 8.90 mas, so 367 light years; the NASA table
// says 369, ESO nearly 400). A young orange dwarf (ESO, eso1821; K7 by the NASA table) in its disc of gas and dust, with a wide gap that
// PDS 70 b has cleared (ESO). PDS 70 b, a gas giant of a few Jupiter masses, about 1000 degrees hot (ESO): a dark world glowing red. Further
// out PDS 70 c with its own disc, in which moons may form (ESO, eso2111). Orbits from the NASA table (20.8 and 34.3 AU), the disc and the
// planets much enlarged; the turning sped up. The caption says so.
const PDS70 = { ra: (14 + 8 / 60 + 10.155 / 3600) * 15, dec: -(41 + 23 / 60 + 52.57 / 3600), ly: 366.6 };
const PDS70_AU = 0.18; // units of the model per AU
EXHIBITS.pds70 = {
  note: "pds70Note",
  pixelRatio: 1,
  label: () => `PDS 70 · ${fmt(PDS70.ly, 0)} ${UI[lang].lightYears}`,
  place: () => nearStar(PDS70, 0.6),
  build(point, eye) {
    const host = stars.find((s) => s.hostname === "PDS 70");
    const planets = host.planets.filter((p) => p.pl_orbsmax).sort((a, b) => a.pl_orbsmax - b.pl_orbsmax);
    const group = new THREE.Group();
    const star = starSurface({ hot: 0xffe2aa, mid: 0xffa040, cool: 0x8a3a10, cells: 6, spots: 0.1 });
    star.scale.setScalar(0.45);
    const glow = corona(1.2, 0.45, 0xffb060, 0x803010);
    const halo = starGlow(0xffc080, 1);
    const plane = new THREE.Group();
    const discR = 15;
    const disc = volumeMesh(BIRTH_DISC_FRAGMENT, {
      uSize: { value: new THREE.Vector2(discR, 1.4) },
      uIn: { value: planets.at(-1).pl_orbsmax * PDS70_AU + 2.2 }, // the dense ring begins outside the outer planet
      uOut: { value: discR },
      uGap: { value: 0.04 },
    });
    disc.scale.set(discR, 1.4, discR);
    let moons = [];
    let dim = { value: 1 };
    const bodies = planets.map((p, i) => {
      const r = p.pl_orbsmax * PDS70_AU;
      const body = gasGiant({ dark: 0x1a0c08, bright: 0x4a2414, heat: i === 0 ? 0xff4a14 : 0xd8380e, light: 0xffc890 });
      body.scale.setScalar(0.28);
      const air = cloudShell(); // deep, glowing clouds round the young giant
      body.add(air);
      const holder = new THREE.Group();
      holder.add(body);
      // on its place from the start: stage 3 flies to PDS 70 c before the first frame, and from the middle it flew to the star
      const phase = i === 0 ? 2.2 : -0.6;
      holder.position.set(Math.cos(phase) * r, 0, -Math.sin(phase) * r);
      if (p.pl_name.endsWith("c")) {
        // the disc round PDS 70 c, where moons may form (ESO)
        const moonDisc = softRing(0.34, 0.75, 0xffa060, 0.5);
        moonDisc.material.uniforms.uOn.value = 1;
        dim = moonDisc.material.uniforms.uOn;
        const lamp = new THREE.PointLight(0xfff0e0, 1.5, 0, 0);
        lamp.position.set(-1.5, 1.5, 1);
        holder.add(lamp);
        holder.add(moonDisc);
        // dust clumping in it, as moons might begin (drawn freely)
        const random = mulberry(70);
        const specks = new THREE.BufferGeometry();
        const at = new Float32Array(900 * 3);
        for (let k = 0; k < 900; k++) {
          const a = random() * Math.PI * 2, rr = k % 90 === 0 ? 0.55 : 0.36 + random() * 0.38;
          at.set([Math.cos(a) * rr, (random() - 0.5) * 0.02, Math.sin(a) * rr], k * 3);
        }
        specks.setAttribute("position", new THREE.BufferAttribute(at, 3));
        // moons in the making: three lumps that sweep up the dust on their way and grow (an artist's picture; none has been seen)
        moons = [[0.43, 0.014, 0], [0.57, 0.021, 2.3], [0.71, 0.016, 4.1]].map(([orbit, size, start], k) => {
          const rock = new THREE.IcosahedronGeometry(1, 3);
          const corner = rock.attributes.position;
          for (let j = 0; j < corner.count; j++) {
            const v = new THREE.Vector3().fromBufferAttribute(corner, j);
            v.multiplyScalar(0.8 + 0.45 * noise3(v.x * 2 + k * 5, v.y * 2, v.z * 2));
            corner.setXYZ(j, v.x, v.y, v.z);
          }
          rock.computeVertexNormals();
          const moon = new THREE.Mesh(rock, new THREE.MeshStandardMaterial({ color: 0xb9b2ac, roughness: 0.9, emissive: 0x2a2220 }));
          const gather = glowSprite(0xffb878, 1, 0.55);
          const path = orbitLine(orbit, 0xffd0a0, 0.35);
          const dustIn = new THREE.BufferGeometry();
          dustIn.setAttribute("position", new THREE.BufferAttribute(new Float32Array(80 * 3), 3));
          const falling = new THREE.Points(dustIn, new THREE.PointsMaterial({ map: glowTexture(), color: 0xffd8b0, size: 3.5, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
          falling.frustumCulled = false;
          const group2 = new THREE.Group();
          group2.add(moon, gather, path, falling);
          group2.visible = false;
          holder.add(group2);
          return { group: group2, moon, gather, falling, orbit, size, start };
        });
        holder.add(new THREE.Points(specks, new THREE.PointsMaterial({ map: glowTexture(), color: 0xffc896, size: 3, sizeAttenuation: false, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })));
      }
      const orbit = orbitLine(r, 0xffc090, 0.12);
      plane.add(holder, orbit);
      return { holder, body, air, name: labelSprite(p.pl_name), r, phase, period: 60 * (p.pl_orbsmax / planets[0].pl_orbsmax) ** 1.5 };
    });
    plane.add(disc);
    plane.rotation.set(0.95, 0, 0.18);
    group.add(star, glow, halo, plane);
    group.position.copy(point);
    const unit = modelUnit(point, eye, discR, 30);
    group.scale.setScalar(unit);
    group.lookAt(eye);
    for (const layer of halo.children) layer.material.uniforms.uSize.value *= unit * 3;
    // the "smoke" outside the paths is the ring of dust left of the disc; its name says so
    const dust = labelSprite(({ de: "Staubring der Scheibe", ja: "円盤のちりの輪", bg: "Прашен пръстен на диска" })[lang] ?? "Ring of dust of the disc");
    plane.updateWorldMatrix(true, false);
    dust.position.set(0, 0, planets.at(-1).pl_orbsmax * PDS70_AU + 4.5).applyMatrix4(plane.matrixWorld);
    group.userData = { star, glow, halo, disc, bodies, moons, dim, since: null, clock: 0, last: 0, close: false, extraMarks: [...bodies.map((b) => b.name), dust] }; // the names keep their size on the screen
    // the last stage of the story: close to PDS 70 c and its own little disc
    group.userData.stage = (id) => {
      const close = id === "pds70c";
      if (close === group.userData.close) return;
      group.userData.close = close;
      dust.visible = !close;
      disc.visible = !close;
      if (!close) return flyToView({ position: eye.clone(), target: point.clone() }, 3500);
      const holder = bodies.at(-1).holder;
      group.updateMatrixWorld(true);
      const at = holder.getWorldPosition(new THREE.Vector3());
      group.userData.nearest ??= controls.minDistance;
      controls.minDistance = unit * 0.5;
      flyToView({ position: at.clone().add(eye.clone().sub(at).setLength(unit * 3.4)), target: at }, 4500);
    };
    return group;
  },
  step(model, t, now) {
    const { star, glow, halo, disc, bodies } = model.userData;
    star.material.uniforms.uTime.value = now;
    glow.material.uniforms.uTime.value = now;
    disc.material.uniforms.uTime.value = now;
    for (const [i, layer] of halo.children.entries()) layer.material.uniforms.uOpacity.value = i === 0 ? 0.6 : 0.2;
    setEye(glow);
    setEye(disc);
    const starWorld = star.getWorldPosition(trappistTmp);
    // the orbits run on their own clock, which stands still while the camera is at a planet
    const data = model.userData;
    data.clock += data.close ? 0 : THREE.MathUtils.clamp(now - data.last, 0, 0.1);
    data.last = now;
    data.since = data.close ? data.since ?? now : null;
    for (const [k, m] of data.moons.entries()) {
      m.group.visible = data.close;
      if (k === 0) data.dim.value += ((data.close ? 0.45 : 1) - data.dim.value) * 0.03; // the disc steps back, the moons stand out
      if (!data.close) continue;
      const age = REDUCED_MOTION ? 20 : now - data.since;
      const grown = THREE.MathUtils.smoothstep(age, 3 + k, 17 + k);
      const a = m.start + age * (0.2 / m.orbit ** 1.5);
      const x = Math.cos(a) * m.orbit, z = -Math.sin(a) * m.orbit;
      m.moon.position.set(x, 0, z);
      m.moon.scale.setScalar(m.size * (0.15 + 0.85 * grown));
      m.moon.rotation.set(age * 0.6, age * 0.4, 0);
      m.gather.position.set(x, 0, z);
      m.gather.scale.setScalar(m.size * (7 - 3.5 * grown));
      const p = m.falling.geometry.attributes.position.array;
      for (let j = 0; j < 80; j++) {
        const left = 1 - ((j * 0.137 + age * 0.35) % 1); // spirals in until it joins the lump
        const turn = j * 2.4 + left * 5;
        p.set([x + Math.cos(turn) * left * 0.12, Math.sin(j) * left * 0.025, z + Math.sin(turn) * left * 0.12], j * 3);
      }
      m.falling.geometry.attributes.position.needsUpdate = true;
    }
    for (const b of bodies) {
      b.air.material.uniforms.uStar.value.copy(starWorld);
      b.air.material.uniforms.uTime.value = now;
      const a = b.phase + (data.clock / b.period) * 2 * Math.PI;
      b.holder.position.set(Math.cos(a) * b.r, 0, -Math.sin(a) * b.r);
      b.holder.getWorldPosition(b.name.position);
      b.body.material.uniforms.uStar.value.copy(starWorld);
      b.body.material.uniforms.uTime.value = now;
      for (const child of b.holder.children) if (child !== b.body && child.material?.uniforms) child.material.uniforms.uTime.value = now;
    }
  },
};

// ---- The birth of a planet, close up (stage 2 of "pds-70-b", "view:pds70birth"). An artist's picture of how a gas giant grows, not a view of
// PDS 70 b itself: gas and dust of the disc spiral in (NASA: particles of rock and ice collide and merge), a small disc forms round the young
// planet, lumps strike it with a flash, and it grows and glows from the heat. Sped up enormously; the caption says all that.
const BIRTH_VERTEX = `
  attribute vec4 aSeed;   // start of the cycle, angle, height, size
  uniform float uTime;
  uniform float uCore;    // radius of the planet now
  uniform float uPix;     // height of the picture in pixels
  uniform float uSpeed;
  varying float vP;
  varying float vSize;
  void main() {
    float p = fract(aSeed.x + uTime * uSpeed * (0.7 + 0.6 * fract(aSeed.y * 7.31)));
    float outer = 9.0 + 3.0 * fract(aSeed.x * 13.7);
    float r = mix(outer, uCore, pow(p, 1.6));
    float arm = floor(aSeed.y * 2.0) * 3.14159265 + (fract(aSeed.y * 2.0) - 0.5) * 2.4; // two spiral streams
    float a = arm + 5.5 * pow(p, 2.2) + uTime * 0.12;
    float h = (aSeed.z - 0.5) * 2.2 * (1.0 - p) * (1.0 - p);
    vec4 mv = modelViewMatrix * vec4(cos(a) * r, h, -sin(a) * r, 1.0);
    gl_Position = projectionMatrix * mv;
    float unit = length(modelMatrix[0].xyz);
    gl_PointSize = clamp(aSeed.w * unit * uPix * 0.5 * projectionMatrix[1][1] / -mv.z, 1.0, 40.0);
    vP = p;
    vSize = aSeed.w;
  }`;
const BIRTH_FRAGMENT = `
  uniform float uOn;
  varying float vP;
  varying float vSize;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    vec3 c = mix(vec3(0.55, 0.2, 0.1), vec3(1.0, 0.55, 0.2), smoothstep(0.1, 0.7, vP));
    c = mix(c, vec3(1.0, 0.92, 0.7), smoothstep(0.75, 1.0, vP));
    float fade = smoothstep(0.0, 0.12, vP) * (1.0 - smoothstep(0.96, 1.0, vP));
    float soft = vSize > 0.5 ? 0.075 : 0.8; // the big ones are puffs of gas, the small ones grains
    gl_FragColor = vec4(c * (1.0 - d * d) * fade * soft * uOn, 1.0);
  }`;
function birthCloud(count, size, spread, seed) {
  const random = seededRandom(seed);
  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) data.set([random(), random(), random(), size + spread * random() ** 3], i * 4);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(data, 4));
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uCore: { value: 0.4 }, uPix: { value: 800 }, uSpeed: { value: 0.07 }, uOn: { value: 0 } },
      vertexShader: BIRTH_VERTEX,
      fragmentShader: BIRTH_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  points.frustumCulled = false; // the shader places the points
  return points;
}
// The lumps of rock and ice in the disc: all in one flat layer, going round the young planet, the inner ones faster. Now and then two of
// them meet: a flash, a cloud of dust and splinters.
function birthRocks() {
  const group = new THREE.Group();
  const random = mulberry(712);
  const shape = new THREE.IcosahedronGeometry(1, 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < shape.attributes.position.count; i++) {
    v.fromBufferAttribute(shape.attributes.position, i);
    v.multiplyScalar(1 + rough(v, 1.2) * 0.6 + rough({ x: v.x + 5, y: v.y, z: v.z }, 3.5) * 0.18);
    shape.attributes.position.setXYZ(i, v.x, v.y * 0.75, v.z);
  }
  shape.computeVertexNormals();
  const stone = grainy(new THREE.MeshStandardMaterial({ color: 0x8a7264, roughness: 0.92, metalness: 0.05, emissive: 0x160a05, flatShading: true }), 3, 1.1, 0.15);
  const count = IS_MOBILE ? 70 : 150;
  const loose = new THREE.InstancedMesh(shape, stone, count);
  loose.frustumCulled = false;
  const paths = Array.from({ length: count }, () => ({ r: 2.4 + random() * 6, a: random() * Math.PI * 2, y: (random() - 0.5) * 0.18, size: 0.038 + random() ** 4 * 0.17, spin: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize() }));
  group.add(loose);
  const crashes = [0, 1, 2, 3, 4, 5].map((i) => {
    const crash = new THREE.Group();
    const pair = [0, 1].map(() => new THREE.Mesh(shape, stone));
    const flash = starGlow(0xffe2b0, 1);
    const puffs = Array.from({ length: 7 }, (_, k) => {
      const puff = puffSprite(k, false);
      puff.material.color.set(0xc08a66);
      return puff;
    });
    const bits = new THREE.InstancedMesh(shape, stone, 40);
    bits.frustumCulled = false;
    const ways = Array.from({ length: 40 }, () => new THREE.Vector3(random() - 0.5, (random() - 0.5) * 0.4, random() - 0.5).normalize().multiplyScalar(0.5 + random()));
    crash.add(...pair, flash, ...puffs, bits);
    group.add(crash);
    return { crash, pair, flash, puffs, bits, ways, offset: i / 6 };
  });
  const turn = new THREE.Object3D();
  group.userData.step = (now, on, unit) => {
    group.visible = on > 0.02;
    paths.forEach((p, i) => {
      const a = p.a + now * 0.28 * p.r ** -1.2;
      turn.position.set(Math.cos(a) * p.r, p.y, -Math.sin(a) * p.r);
      turn.quaternion.setFromAxisAngle(p.spin, now * 0.35 + i);
      turn.scale.setScalar(p.size * on);
      turn.updateMatrix();
      loose.setMatrixAt(i, turn.matrix);
    });
    loose.instanceMatrix.needsUpdate = true;
    for (const [i, c] of crashes.entries()) {
      const time = now / 3.4 + c.offset;
      const k = Math.floor(time), age = time - k; // 0 to 0.4 they close in, then they strike
      const a = k * 2.4 + i * 1.7, r = 3 + (((k * 7 + i * 3) % 5) / 4) * 3;
      c.crash.position.set(Math.cos(a) * r, 0, -Math.sin(a) * r);
      const big = 0.5 + (((k * 11 + i * 5) % 7) / 6) * 1.1; // strikes of different sizes
      c.crash.scale.setScalar(big);
      const since = (age - 0.4) / 0.6;
      c.pair.forEach((rock, j) => {
        rock.visible = since < 0;
        rock.position.set((j ? 1 : -1) * (0.2 + Math.max(0, 0.4 - age) * 3.2), 0, 0);
        rock.rotation.set(now + j, now * 0.7, 0);
        rock.scale.setScalar((j ? 0.2 : 0.27) * on);
      });
      const hit = since >= 0;
      c.bits.visible = hit;
      c.flash.children.forEach((layer, j) => {
        layer.material.uniforms.uSize.value = unit * big * (j ? 3 : 1.4) * (0.5 + Math.max(since, 0) * 1.5);
        layer.material.uniforms.uOpacity.value = hit ? Math.max(0, 1 - since * 3.5) * (j ? 0.45 : 1) * on : 0;
      });
      c.puffs.forEach((puff, j) => {
        puff.visible = hit;
        const w = c.ways[j];
        puff.position.copy(w).multiplyScalar(Math.max(since, 0) * 0.7);
        puff.scale.setScalar(0.3 + Math.max(since, 0) * 1.3);
        puff.material.opacity = Math.max(0, 0.7 * (1 - since)) * on;
      });
      if (!hit) continue;
      c.ways.forEach((w, j) => {
        turn.position.copy(w).multiplyScalar(since * (j < 14 ? 1.4 : 2.1));
        turn.rotation.set(since * 5 + j, j, since * 3);
        turn.scale.setScalar((j < 14 ? 0.016 + (j % 4) * 0.012 : 0.006 + (j % 3) * 0.004) * (1 - since * 0.6) * on); // pieces and fine fragments
        turn.updateMatrix();
        c.bits.setMatrixAt(j, turn.matrix);
      });
      c.bits.instanceMatrix.needsUpdate = true;
    }
  };
  return group;
}
EXHIBITS.pds70birth = {
  note: "pds70BirthNote",
  pixelRatio: 1.25,
  label: () => "PDS 70 b",
  place: () => nearStar(PDS70, 0.6),
  build(point, eye) {
    const group = new THREE.Group();
    const plane = new THREE.Group();
    const body = gasGiant({ dark: 0x1c0a06, bright: 0x6e2c12, heat: 0x9a2c0a, light: 0xffc890 });
    const halo = starGlow(0xff7028, 1);
    const grains = birthCloud(IS_MOBILE ? 2500 : 6000, 0.05, 0.13, 71);
    const gas = birthCloud(IS_MOBILE ? 200 : 450, 0.8, 1.2, 72);
    const rocks = birthRocks();
    const starlight = new THREE.DirectionalLight(0xffd0a0, 2.6);
    starlight.position.set(-11, 5, 8);
    group.add(starlight, starlight.target, new THREE.AmbientLight(0xff9060, 0.35));
    const inner = softRing(0.9, 4.5, 0xff8a40, 0.5);
    const outer = softRing(3, 10, 0xa8401c, 0.22);
    const flashes = [0, 1, 2, 3, 4].map(() => starGlow(0xfff0c8, 1));
    const air = cloudShell();
    body.add(air);
    plane.add(body, grains, gas, rocks, inner, outer, ...flashes);
    plane.rotation.set(0.5, 0, 0.12);
    // the young star in the distance, whose light falls on the planet
    const star = starGlow(0xffd090, 1);
    star.position.set(-11, 5, -8);
    group.add(plane, halo, star);
    group.position.copy(point);
    const unit = modelUnit(point, eye, 9, 24);
    group.scale.setScalar(unit);
    group.lookAt(eye);
    for (const layer of star.children) layer.material.uniforms.uSize.value = unit * 5;
    const words = ({ de: ["▶ Näher an den Planeten", "◀ Zurück"], ja: ["▶ 惑星に近づく", "◀ 戻る"], bg: ["▶ По-близо до планетата", "◀ Назад"] })[lang] ?? ["▶ Closer to the planet", "◀ Back"];
    let nearest = 0;
    const button = toggleButton(group, words[0], words[1], (going) => {
      if (!going) {
        controls.minDistance = nearest;
        return flyToView({ position: eye.clone(), target: point.clone() }, 3000);
      }
      nearest = controls.minDistance;
      controls.minDistance = unit;
      flyToView({ position: point.clone().add(eye.clone().sub(point).setLength(unit * 8.5)), target: point.clone() }, 3500);
    });
    group.userData = { air, body, halo, grains, gas, rocks, inner, outer, flashes, star, unit, button, on: null, off: null, near: unit * 0.2 };
    return group;
  },
  step(model, t, now) {
    const { body, halo, grains, gas, rocks, inner, outer, flashes, star, unit } = model.userData;
    const S = THREE.MathUtils.smoothstep;
    const grow = S(t, 3, 24); // from a small seed to a giant
    const radius = 0.3 + 1.5 * grow;
    body.scale.setScalar(radius);
    body.rotation.y = now * 0.12;
    body.material.uniforms.uTime.value = now * 0.6;
    body.material.uniforms.uStar.value.copy(star.getWorldPosition(trappistTmp));
    model.userData.air.material.uniforms.uStar.value.copy(trappistTmp);
    model.userData.air.material.uniforms.uTime.value = now;
    for (const [i, layer] of halo.children.entries()) {
      layer.material.uniforms.uSize.value = unit * radius * (i === 0 ? 3.2 : 6);
      layer.material.uniforms.uOpacity.value = (i === 0 ? 0.35 : 0.12) * (0.4 + 0.6 * grow) * (1 + 0.08 * Math.sin(now * 3));
    }
    const height = renderer.domElement.height;
    rocks.userData.step(REDUCED_MOTION ? 0 : now, S(t, 0, 3), unit);
    for (const cloud of [grains, gas]) {
      const u = cloud.material.uniforms;
      u.uTime.value = REDUCED_MOTION ? 0 : now * 0.6;
      u.uCore.value = radius * 1.02;
      u.uPix.value = height;
      u.uOn.value = S(t, 0, 3);
    }
    for (const [i, ring] of [inner, outer].entries()) {
      ring.material.uniforms.uTime.value = now * (i ? 1.2 : 3.5);
      ring.material.uniforms.uOn.value = S(t, 2, 10) * (i ? 1 : 0.4 + 0.6 * grow);
    }
    // lumps strike the planet: short flashes on the side that is seen
    for (const [i, flash] of flashes.entries()) {
      const period = 1.7 + i * 0.45;
      const k = Math.floor(now / period + i * 0.37);
      const big = 0.5 + (((k * 5 + i * 3) % 7) / 6) * 1.2;
      const age = (now / period + i * 0.37) % 1;
      const a = (Math.sin(k * 12.9 + i) * 0.5) * 2.4 + 1.6;
      const y = Math.sin(k * 7.7 + i * 3) * 0.45;
      flash.position.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)).multiplyScalar(radius * 1.03);
      const power = REDUCED_MOTION || t < 4 ? 0 : Math.max(0, 1 - age * 4);
      for (const [j, layer] of flash.children.entries()) {
        layer.material.uniforms.uSize.value = unit * radius * big * (j ? 1.6 : 0.8) * (0.6 + age * 2);
        layer.material.uniforms.uOpacity.value = power * (j ? 0.35 : 0.9);
      }
    }
  },
};

// ---- The Great Red Spot of Jupiter (the discovery "great-red-spot", "view:redspot")
// At Jupiter on the map, close above the spot. Jupiter with its real map (textures/jupiter.jpg; the spot lies in it at u 0.364, v 0.389 from
// below), its clouds stirred a little, and the spot turning as a vortex, against the clock as in the southern half (two copies, each turned
// at most 40 s, blended, so it does not wind up). Beside it the Earth for the size: the spot is twice as wide as the Earth (NASA), and the
// Earth is drawn to that scale. The turning is much sped up; the caption says so.
const RED_SPOT = { u: 0.364, v: 0.389, a: 0.17, b: 0.1 }; // the centre on the map, its half width and half height in radians
const JUPITER_FRAGMENT = `
  uniform sampler2D uMap;
  uniform vec3 uSun;
  uniform float uTime;
  uniform vec4 uSpot;   // u, v of the centre, half width, half height (radians)
  uniform vec4 uScars[24]; // impact scars: direction xyz on the planet, strength w
  uniform float uStorm;    // 1: draw the storm in detail (view:redspot), 0: the map alone
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  ${NOISE_GLSL}
  vec2 turn(vec2 d, float angle) { float c = cos(angle), s = sin(angle); return vec2(c * d.x - s * d.y, s * d.x + c * d.y); }
  // the map turned round the spot by the phase p: inside the oval the clouds go round, faster towards the middle
  vec3 vortex(vec2 uv, float p) {
    float lat = (uv.y - 0.5) * 3.14159265;
    vec2 d = vec2((uv.x - uSpot.x) * 6.2831853 * cos(lat), (uv.y - uSpot.y) * 3.14159265);
    vec2 e = d / uSpot.zw;                                  // in the oval: its edge at length 1
    float r = length(e);
    float spin = 0.09 * (1.0 - smoothstep(0.15, 1.25, r)) * (0.6 + 0.4 * smoothstep(0.0, 0.5, r));
    vec2 q = turn(e, -spin * p) * uSpot.zw;                 // turned back: where the cloud here came from
    vec2 back = vec2(q.x / (6.2831853 * cos(lat)) + uSpot.x, q.y / 3.14159265 + uSpot.y);
    return texture2D(uMap, back).rgb;
  }
  // the fine structure of the storm in the oval e: threads wound into a spiral that turns against the clock
  float threads(vec2 e) {
    float r = length(e);
    float a = atan(e.y, e.x) + 3.6 * r - uTime * 0.22;
    vec3 q = vec3(cos(a) * 2.2, sin(a) * 2.2, r * 7.0);
    float warp = noise(q * 1.7 + 3.0);
    return 0.5 * noise(q + warp) + 0.3 * noise(q * 2.3 + warp * 2.0) + 0.2 * noise(q * 5.1);
  }
  // the churning clouds to the west of the storm
  float wake(vec2 e) {
    vec2 q = e * 3.0 + vec2(uTime * 0.08, 0.0);
    vec2 w = vec2(noise(vec3(q, uTime * 0.04)), noise(vec3(q + 5.0, uTime * 0.04))) - 0.5;
    q += w * 3.2;
    return 0.6 * noise(vec3(q * 1.4, 1.0)) + 0.4 * noise(vec3(q * 3.7, 2.0));
  }
  void main() {
    vec3 s = normalize(vLocal);
    vec2 uv = vec2(atan(s.z, -s.x) / 6.2831853 + 0.5, asin(clamp(s.y, -1.0, 1.0)) / 3.14159265 + 0.5);
    // a slow stir of the clouds everywhere
    vec2 stir = vec2(noise(vec3(uv * vec2(40.0, 80.0), uTime * 0.05)), noise(vec3(uv * vec2(40.0, 80.0) + 7.0, uTime * 0.05))) - 0.5;
    uv += stir * vec2(0.0012, 0.0006);
    float p1 = mod(uTime, 40.0);
    float p2 = mod(uTime + 20.0, 40.0);
    float w1 = 1.0 - abs(p1 / 20.0 - 1.0);
    vec3 col = mix(vortex(uv, p2), vortex(uv, p1), w1);
    // sharper: the fine differences of the real map made stronger, and fine swirls between them (drawn, not measured), drawn out along the bands
    vec2 px = vec2(1.0 / 3600.0, 1.0 / 1800.0) * 1.6;
    vec3 around = 0.25 * (texture2D(uMap, uv + vec2(px.x, 0.0)).rgb + texture2D(uMap, uv - vec2(px.x, 0.0)).rgb + texture2D(uMap, uv + vec2(0.0, px.y)).rgb + texture2D(uMap, uv - vec2(0.0, px.y)).rgb);
    col += (texture2D(uMap, uv).rgb - around) * 1.1;
    vec3 fine = s * vec3(55.0, 190.0, 55.0);
    float curl = noise(s * vec3(24.0, 60.0, 24.0) + vec3(uTime * 0.03, 0.0, 0.0));
    float swirl = 0.65 * noise(fine + curl * 7.0) + 0.35 * noise(fine * 2.6 + curl * 11.0);
    col *= 1.0 + (swirl - 0.5) * 0.12;
    // the spot a little redder than in the pale map, as its name says
    float lat = (uv.y - 0.5) * 3.14159265;
    vec2 d = vec2((uv.x - uSpot.x) * 6.2831853 * cos(lat), (uv.y - uSpot.y) * 3.14159265) / uSpot.zw;
    col = mix(col, col * vec3(1.2, 0.82, 0.68), 0.55 * (1.0 - smoothstep(0.55, 1.0, length(d))));
    float relief = 0.0;
    float r0 = length(d);
    if (uStorm > 0.5 && r0 < 3.4) {
      vec3 up = normalize(vNormalW);
      vec3 eastW = normalize(cross(vec3(0.0, 1.0, 0.0), up));
      vec3 northW = cross(up, eastW);
      vec3 toSun = normalize(uSun - vWorld);
      vec2 sunE = vec2(dot(toSun, eastW), dot(toSun, northW));
      float inside = 1.0 - smoothstep(0.95, 1.35, r0);
      float h = threads(d);
      float band = smoothstep(0.32, 0.72, h);
      vec3 storm = mix(vec3(0.50, 0.15, 0.07), vec3(0.93, 0.55, 0.33), band);
      storm = mix(storm, vec3(0.40, 0.10, 0.05), 1.0 - smoothstep(0.1, 0.5, r0));            // the darker heart
      storm = mix(storm, vec3(0.98, 0.78, 0.55), smoothstep(0.66, 0.82, h) * 0.8);
      col = mix(col, storm * (0.55 + 0.9 * dot(col, vec3(0.34))), inside * 0.82);
      float collar = exp(-pow((r0 - 1.17) / 0.13, 2.0));                                     // the pale ring round the storm
      col = mix(col, vec3(0.96, 0.90, 0.80), collar * (0.3 + 0.5 * smoothstep(0.35, 0.7, h)));
      relief = (threads(d + sunE * 0.035) - h) * -2.2 * inside;                              // shade, as if the threads stood up
      float west = smoothstep(0.9, 1.5, -d.x) * (1.0 - smoothstep(2.2, 3.2, -d.x)) * (1.0 - smoothstep(0.5, 1.5, abs(d.y - 0.15)));
      if (west > 0.001) {
        float w = wake(d);
        col = mix(col, mix(vec3(0.55, 0.33, 0.22), vec3(1.0, 0.96, 0.90), smoothstep(0.35, 0.68, w)), west * 0.75);
        relief += (wake(d + sunE * 0.04) - w) * -1.6 * west;
      }
    }
    // dark ringed scars of impacts (only in "view:sl9"; elsewhere unset, so 0): a dark core and a thin dark ring round it
    for (int i = 0; i < 24; i++) {
      float ds = distance(normalize(vLocal), normalize(uScars[i].xyz + 1e-5)) / max(length(uScars[i].xyz), 0.2);
      col *= max(0.08, 1.0 - uScars[i].w * (0.75 * exp(-pow(ds / 0.032, 2.0)) + 0.5 * exp(-pow((ds - 0.07) / 0.015, 2.0)) + 0.2 * exp(-pow(ds / 0.11, 2.0))));
    }
    vec3 n = normalize(vNormalW);
    vec3 L = normalize(uSun - vWorld);
    vec3 V = normalize(cameraPosition - vWorld);
    float diff = max(dot(n, L), 0.0);
    float mu = max(dot(n, V), 0.0);
    col = pow(col, vec3(1.35));                                            // more of the tan, brown and orange of the bands (NASA)
    col = mix(vec3(dot(col, vec3(0.3, 0.55, 0.15))), col, 1.35);
    col *= 1.0 + clamp(relief, -0.45, 0.45);
    // light like a spacecraft photo of Jupiter (Cassini, Juno): tan and brown belts, cream zones, more contrast, a soft edge between day
    // and night (light scattered in the upper clouds) and the disc darker towards its edge
    {
      vec3 c = col;
      c = mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 0.9) * vec3(1.0, 0.95, 0.86); // tan and brown belts, cream zones (not yellow)
      c = clamp((c - 0.45) * 1.3 + 0.45, 0.0, 1.0);                        // more contrast, as in a processed photo
      float cosI = dot(n, L);
      float soft = smoothstep(-0.06, 0.35, cosI);                          // the twilight band
      float limb = pow(mu, 0.45);                                          // darker towards the edge of the disc
      float shade = mix(soft * 0.3, pow(max(cosI, 0.0), 0.85) * 1.3, smoothstep(0.0, 0.3, cosI)) * limb;
      vec3 lit = c * shade;
      lit += vec3(1.0, 0.93, 0.82) * pow(1.0 - mu, 6.0) * smoothstep(0.0, 0.5, cosI) * 0.12; // a thin warm haze at the very edge
      gl_FragColor = vec4(lit, 1.0);
    }
  }`;
// High clouds over a gas giant: white wisps that drift with the bands (east and west by turns), lit by the Sun; a thin shell just above
// the planet, so they move over the clouds below. uSpot keeps the middle of a storm clear.
const HIGH_CLOUD_FRAGMENT = `
  uniform vec3 uSun;
  uniform float uTime;
  uniform vec3 uClear;    // a direction (in the space of the shell) kept free of high clouds, 0 for none
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  ${NOISE_GLSL}
  void main() {
    vec3 s = normalize(vLocal);
    float lat = asin(clamp(s.y, -1.0, 1.0));
    float lon = atan(s.z, -s.x);
    float drift = sin(lat * 14.0) * 0.012 * uTime;            // the bands go east and west by turns
    vec3 q = vec3(cos(lon + drift) * 6.0, lat * 28.0, sin(lon + drift) * 6.0);
    float n = 0.5 * noise(q) + 0.3 * noise(q * vec3(2.1, 1.0, 2.1) + 7.0) + 0.2 * noise(q * vec3(5.0, 2.0, 5.0) + 3.0);
    float a = smoothstep(0.62, 0.86, n) * 0.32;
    a *= 1.0 - (1.0 - smoothstep(0.15, 0.3, distance(s, uClear))) * step(0.5, length(uClear));
    vec3 n3 = normalize(vNormalW);
    float diff = max(dot(n3, normalize(uSun - vWorld)), 0.0);
    gl_FragColor = vec4(vec3(0.98, 0.96, 0.92) * (diff * 1.1 + 0.02), a * smoothstep(-0.05, 0.15, diff + 0.1));
  }`;
// the thin bright haze at the edge of a planet, seen against space: a shell a little bigger than the planet, its light added
function atmosphereHalo(color, strength = 1) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: { uSun: { value: new THREE.Vector3() }, uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } },
      vertexShader: ROCKY_VERTEX,
      fragmentShader: `
        uniform vec3 uSun;
        uniform vec3 uColor;
        uniform float uStrength;
        varying vec3 vLocal;
        varying vec3 vNormalW;
        varying vec3 vWorld;
        void main() {
          vec3 n = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vWorld);
          float edge = 1.0 - abs(dot(n, V));
          float lit = smoothstep(-0.25, 0.35, dot(n, normalize(uSun - vWorld)));
          gl_FragColor = vec4(uColor * pow(edge, 5.0) * lit * uStrength, 1.0);
        }`,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
}
// Small specks of cloud that ride the storm: they go round the middle of the oval against the clock, fastest in its outer ring (its
// collar) and slow in the middle, so the eye can follow the turning. Placed each frame on the sphere (CPU, a few thousand).
const STORM_SPECKS = IS_MOBILE ? 1500 : 3500;
function stormSpecks() {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(STORM_SPECKS * 3), 3));
  const color = new Float32Array(STORM_SPECKS * 3);
  const random = mulberry(1665);
  const specks = [];
  for (let i = 0; i < STORM_SPECKS; i++) {
    const e = random() < 0.7 ? 0.55 + random() * 0.6 : Math.sqrt(random()) * 1.25; // the place in the oval (1 is its edge), most in its collar
    specks.push({ e, a: random() * Math.PI * 2, h: 0.002 + random() * 0.004 });
    const warm = e < 1 ? 0.6 + 0.4 * random() : 0.2 * random();
    color.set([0.95, 0.8 - 0.2 * warm, 0.66 - 0.3 * warm], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(color, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 1.4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
  points.frustumCulled = false;
  points.userData.specks = specks;
  return points;
}
EXHIBITS.redspot = {
  note: "redspotNote",
  hideSolar: true, // our own Jupiter stands there; seen from the plane of the orbits, the map would lay a band across it
  label: () => ({ de: "Großer Roter Fleck", ja: "大赤斑", bg: "Голямото червено петно" })[lang] ?? "Great Red Spot",
  place() {
    const body = solar.bodies.find((b) => b.name === "Jupiter");
    const jupiter = body.mesh.getWorldPosition(new THREE.Vector3());
    const sun = solar.group.getWorldPosition(new THREE.Vector3());
    const R = body.mesh.geometry.parameters.radius * body.mesh.scale.x * 1.02; // a little over the planet of the map
    const toSun = sun.clone().sub(jupiter).normalize();
    const side = toSun.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    // the spot faces a direction between the Sun and the side, so it is lit and the edge of the planet curves through the picture
    const facing = toSun.clone().multiplyScalar(0.55).addScaledVector(side, 0.83).add(new THREE.Vector3(0, -0.36, 0)).normalize();
    const spot = jupiter.clone().addScaledVector(facing, R);
    const up = new THREE.Vector3(0, 1, 0);
    const eye = spot.clone().addScaledVector(facing, R * 0.95).addScaledVector(up, R * 0.25);
    this.at = { jupiter, R, facing };
    return { point: spot.clone().addScaledVector(up, R * 0.12), eye };
  },
  build(point, eye) {
    const { jupiter, R, facing } = this.at;
    const sun = solar.group.getWorldPosition(new THREE.Vector3());
    const group = new THREE.Group();
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(1, 160, 120),
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: textureLoader.load("textures/jupiter.jpg") },
          uSun: { value: sun },
          uTime: { value: 0 },
          uSpot: { value: new THREE.Vector4(RED_SPOT.u, RED_SPOT.v, RED_SPOT.a, RED_SPOT.b) },
          uStorm: { value: 1 },
        },
        vertexShader: ROCKY_VERTEX,
        fragmentShader: JUPITER_FRAGMENT,
      })
    );
    planet.position.copy(jupiter);
    planet.scale.setScalar(R);
    // turn the planet so the spot (its place in the map) faces where the camera looks; the north pole stays up
    const lat = (RED_SPOT.v - 0.5) * Math.PI;
    const lon = (RED_SPOT.u - 0.5) * 2 * Math.PI;
    const spotLocal = new THREE.Vector3(-Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
    const flat = (v) => new THREE.Vector2(v.x, v.z).normalize();
    const a = Math.atan2(flat(spotLocal).y, flat(spotLocal).x) - Math.atan2(flat(facing).y, flat(facing).x);
    planet.rotation.y = a;
    // the Earth for the size, beside the spot: its width is half the width of the spot (NASA)
    const earthRadius = (R * RED_SPOT.a) / 2;
    // the same Earth as on the map: day and night side, relief, the shining sea, clouds and the blue air
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), earthMaterial());
    earth.scale.setScalar(earthRadius);
    addClouds(earth, 1);
    const air = new THREE.Mesh(
      new THREE.SphereGeometry(ATMOSPHERE_RATIO, 64, 48),
      new THREE.ShaderMaterial({ uniforms: { uLightDir: earth.material.uniforms.uLightDir }, vertexShader: ATMOSPHERE_VERTEX, fragmentShader: ATMOSPHERE_FRAGMENT, side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })
    );
    earth.add(air);
    const side = facing.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const spotWorld = jupiter.clone().addScaledVector(new THREE.Vector3(facing.x, Math.sin(lat), facing.z).normalize(), R);
    earth.position.copy(spotWorld).addScaledVector(facing, R * 0.22).addScaledVector(side, -R * 0.36).add(new THREE.Vector3(0, R * 0.12, 0));
    const earthLabel = labelSprite(({ de: "Erde", ja: "地球", bg: "Земята" })[lang] ?? "Earth");
    earthLabel.position.copy(earth.position);
    earthLabel.center.set(0.5, -1.6);
    // on a narrow screen (a phone held upright) there is no room beside the spot: the Earth stands above it
    if (camera.aspect < 0.9) earth.position.copy(spotWorld).addScaledVector(facing, R * 0.22).add(new THREE.Vector3(0, R * 0.3, 0));
    earthLabel.position.copy(earth.position);
    earth.material.uniforms.uLightDir.value.copy(sun).sub(earth.position).normalize();
    earth.rotation.z = 0.2;
    // the middle of the spot on the turned planet, and the directions east and north there (for the specks)
    planet.updateMatrixWorld();
    const centre = planet.localToWorld(spotLocal.clone()).sub(jupiter).normalize();
    const east = new THREE.Vector3(0, 1, 0).cross(centre).normalize();
    const north = centre.clone().cross(east);
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(1, 128, 96),
      new THREE.ShaderMaterial({
        uniforms: { uSun: { value: sun }, uTime: { value: 0 }, uClear: { value: spotLocal.clone() } },
        vertexShader: ROCKY_VERTEX,
        fragmentShader: HIGH_CLOUD_FRAGMENT,
        transparent: true,
        depthWrite: false,
      })
    );
    clouds.position.copy(jupiter);
    clouds.scale.setScalar(R * 1.004);
    clouds.rotation.y = a;
    const halo = atmosphereHalo(0xcfe0ff, 0.45);
    halo.visible = false; // the edge of Jupiter is drawn by its own light (JUPITER_FRAGMENT)
    halo.position.copy(jupiter);
    halo.scale.setScalar(R * 1.035);
    halo.material.uniforms.uSun.value.copy(sun);
    const specks = stormSpecks();
    const storms = jupiterStorms({ jupiter, R, centre, east, north });
    group.add(planet, clouds, halo, specks, storms, earth);
    // the Earth fades in after the arrival and out again in the last stage of the story
    const solid = [];
    earth.traverse((o) => {
      if (!o.material) return;
      const m = o.material;
      if (m.transparent && m.blending === THREE.NormalBlending) {
        // the clouds have an alpha of their own: it is scaled instead
        m.uniforms.uShow = { value: 0 };
        m.fragmentShader = "uniform float uShow;" + String.fromCharCode(10) + m.fragmentShader.replace(/}\s*$/, " gl_FragColor.a *= uShow; }");
        solid.push(m);
        return;
      }
      m.transparent = true;
      m.blendDst = m.blending === THREE.AdditiveBlending ? THREE.OneFactor : THREE.OneMinusConstantAlphaFactor;
      m.blending = THREE.CustomBlending;
      m.blendSrc = THREE.ConstantAlphaFactor;
      m.blendAlpha = 0;
      solid.push(m);
    });
    group.userData = { spotSize: { a: RED_SPOT.a, b: RED_SPOT.b }, storms, planet, clouds, specks, earth, earthLabel, solid, show: 0, want: 1, frame: { jupiter, R, centre, east, north }, extraMarks: [earthLabel], labelCenter: camera.aspect < 0.9 ? 8 : undefined };
    group.userData.stage = (id) => (group.userData.want = id === "redspotdeep" ? 0 : 1);
    return group;
  },
  step(model, t, now) {
    const { planet, clouds, specks, earth, frame } = model.userData;
    const data = model.userData;
    const want = t > 1.5 ? data.want : 0;
    data.show = REDUCED_MOTION ? data.want : THREE.MathUtils.clamp(data.show + Math.sign(want - data.show) * 0.007, 0, 1);
    for (const m of data.solid) {
      if (m.uniforms.uShow) m.uniforms.uShow.value = data.show;
      else m.blendAlpha = data.show;
    }
    earth.visible = data.show > 0;
    data.earthLabel.visible = data.show > 0.5;
    planet.material.uniforms.uTime.value = now;
    clouds.material.uniforms.uTime.value = now;
    if (!REDUCED_MOTION) data.storms.userData.step(now);
    earth.rotation.y = REDUCED_MOTION ? 0 : now * 0.1;
    const drift = REDUCED_MOTION ? 0 : now * 0.015;
    earth.children[0].rotation.y = drift;
    earth.material.uniforms.uCloudRot.value = drift;
    // the specks: round the middle of the oval against the clock (in the southern half, as the storm turns), slow inside, fast in the
    // collar, a little slower again outside it, where they join the bands
    const { jupiter, R, centre, east, north } = frame;
    const p = specks.geometry.attributes.position.array;
    const v = new THREE.Vector3();
    for (const [i, sp] of specks.userData.specks.entries()) {
      const w = 0.14 * THREE.MathUtils.smoothstep(sp.e, 0.1, 0.85) * (1 - 0.6 * THREE.MathUtils.smoothstep(sp.e, 1.0, 1.25));
      const ang = sp.a + now * w;
      v.copy(centre)
        .addScaledVector(east, Math.cos(ang) * sp.e * RED_SPOT.a)
        .addScaledVector(north, Math.sin(ang) * sp.e * RED_SPOT.b)
        .normalize()
        .multiplyScalar(R * (1 + sp.h))
        .add(jupiter);
      p[i * 3] = v.x;
      p[i * 3 + 1] = v.y;
      p[i * 3 + 2] = v.z;
    }
    specks.geometry.attributes.position.needsUpdate = true;
  },
};

// Thunderstorms in the belt west of the Great Red Spot: Galileo saw them there in 1999, white towers of cloud with lightning (Cornell and
// Caltech on Gierasch et al., Nature 2000). Not inside the spot. Size, brightness and pace of the flashes are free (an artist's picture).
function jupiterStorms({ jupiter, R, centre, east, north }) {
  const group = new THREE.Group();
  const random = mulberry(1999);
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "rgba(255,255,255,1)");
  fade.addColorStop(0.4, "rgba(255,255,255,0.45)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c);
  const at = (x, y, lift) => centre.clone().addScaledVector(east, x * RED_SPOT.a).addScaledVector(north, y * RED_SPOT.b).normalize().multiplyScalar(R * lift).add(jupiter);
  const sprite = (color, blending, size, position, opacity) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, blending, opacity, transparent: true, depthWrite: false }));
    s.scale.setScalar(size);
    s.position.copy(position);
    group.add(s);
    return s;
  };
  const unit = R * RED_SPOT.a;
  for (let i = 0; i < 34; i++) {
    const x = -1.35 - random() * 0.55;
    const y = 0.55 + (random() - 0.5) * 0.36;
    sprite(i % 3 ? 0xf4efe6 : 0x8d7668, THREE.NormalBlending, unit * (0.04 + random() * 0.09), at(x, y, 1.008 + random() * 0.004), 0.16 + random() * 0.2);
  }
  const places = [[-1.55, 0.55], [1.7, -0.75], [-2.3, -1.2], [0.4, 1.7], [2.4, 0.9], [-0.6, -1.9], [-2.7, 1.5], [-1.9, -0.2], [2.9, -0.1], [1.3, 1.35], [-1.4, 1.7], [1.1, -1.65], [-2.9, 0.2], [2.2, -1.6]];
  const cells = places.map(([x0, y0]) => {
    const x = x0 + (random() - 0.5) * 0.3;
    const y = y0 + (random() - 0.5) * 0.2;
    const glow = sprite(0xbcd4ff, THREE.AdditiveBlending, unit * (0.09 + random() * 0.1), at(x, y, 1.018), 0);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3 * 2 * 14), 3));
    const bolt = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    bolt.frustumCulled = false;
    group.add(bolt);
    return { x, y, glow, bolt, next: -1, wait: random() * 9, start: -9 };
  });
  group.userData.step = (now) => {
    for (const cell of cells) {
      if (cell.next < 0 || cell.next - now > 40) cell.next = now + cell.wait;
      if (now > cell.next) {
        cell.start = now;
        cell.next = now + 7 + random() * 16;
        // a new forked bolt: a jagged main stroke over the cloud tops with side branches
        const array = cell.bolt.geometry.attributes.position.array;
        let x = cell.x;
        let y = cell.y;
        let heading = random() * Math.PI * 2;
        for (let k = 0; k < 14; k++) {
          const branch = k % 3 === 2;
          const turn = heading + (random() - 0.5) * (branch ? 3 : 1.4);
          const nx = x + Math.cos(turn) * 0.018;
          const ny = y + Math.sin(turn) * 0.028;
          at(x, y, 1.02).toArray(array, k * 6);
          at(nx, ny, 1.02).toArray(array, k * 6 + 3);
          if (!branch) [x, y, heading] = [nx, ny, turn];
        }
        cell.bolt.geometry.attributes.position.needsUpdate = true;
      }
      const age = now - cell.start;
      // two quick strokes, then an afterglow in the cloud
      const light = age < 0.07 ? 1 : age < 0.13 ? 0.15 : age < 0.2 ? 0.9 : Math.max(0, 0.5 - (age - 0.2) * 1.4);
      cell.glow.material.opacity = light * 0.55;
      cell.bolt.material.opacity = age < 0.22 ? light * 0.7 : 0;
    }
  };
  return group;
}

// ---- The rings of Saturn (the discovery "saturn-rings", "view:saturnrings")
// At Saturn on the map, a little above the plane of its rings (the rings of the map, saturnRings, with the real proportions), just
// outside the A ring, looking down across the rings towards the planet. Round the camera thousands of chunks of ice and rock go round Saturn, the inner ones faster
// (Kepler), sparse in the C ring, dense in the B ring, none in the Cassini Division, many in the A ring; a dust of tiny grains glitters
// between them. The rings are billions of chunks from dust grains to the size of a house, and their main rings are mostly about 10 m
// thick (NASA): here the chunks are enormously enlarged, the layer far thicker, the turning sped up. The caption says so.
const RING_ZONES = [
  [1.239, 1.527, 0.12], // the C ring: thin
  [1.527, 1.95, 1], // the B ring: dense
  [2.025, 2.269, 0.55], // the A ring (the Cassini Division between them is left empty)
];
const RING_CHUNKS = IS_MOBILE ? 2800 : 9000;
const RING_GRAINS = IS_MOBILE ? 7000 : 18000;
function ringRadius(random) {
  const total = RING_ZONES.reduce((s, [a, b, d]) => s + (b - a) * d, 0);
  let x = random() * total;
  for (const [a, b, d] of RING_ZONES) {
    if (x < (b - a) * d) return a + x / d;
    x -= (b - a) * d;
  }
  return 2.2;
}
EXHIBITS.saturnrings = {
  note: "saturnringsNote",
  label: () => ({ de: "Saturnringe", ja: "土星の環", bg: "Пръстените на Сатурн" })[lang] ?? "Saturn's rings",
  place() {
    const body = solar.bodies.find((b) => b.name === "Saturn");
    body.mesh.updateWorldMatrix(true, true);
    const saturn = body.mesh.getWorldPosition(new THREE.Vector3());
    const r = body.mesh.geometry.parameters.radius * body.mesh.getWorldScale(new THREE.Vector3()).x;
    const ringGroup = body.mesh.children.find((c) => c.userData.material);
    const q = ringGroup.getWorldQuaternion(new THREE.Quaternion());
    const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const sun = solar.group.getWorldPosition(new THREE.Vector3());
    // in the plane, a direction a little round from the Sun: the lit side of the rings, with the planet lit from the side
    const toSun = sun.clone().sub(saturn);
    const inPlane = toSun.clone().addScaledVector(normal, -toSun.dot(normal)).normalize().applyAxisAngle(normal, 0.9);
    const eye = saturn.clone().addScaledVector(inPlane, r * 3.05).addScaledVector(normal, r * 0.8);
    const point = saturn.clone().addScaledVector(inPlane, r * 1.3);
    this.at = { saturn, r, q, angle0: 0, inPlane, normal };
    return { point, eye };
  },
  build(point, eye) {
    const { saturn, r, q, inPlane, normal } = this.at;
    const group = new THREE.Group(); // in the plane of the rings: y is the normal of the rings
    group.position.copy(saturn);
    group.quaternion.copy(q);
    group.scale.setScalar(r);
    group.updateMatrixWorld();
    // the angle of the camera round Saturn, in the plane of the rings: the chunks lie in a sector round it
    const local = group.worldToLocal(eye.clone());
    const camAngle = Math.atan2(local.z, local.x);
    const random = mulberry(11);
    const chunk = new THREE.IcosahedronGeometry(1, 1);
    // make each chunk a lumpy rock: push the corners in and out a little
    const pos = chunk.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = 0.75 + 0.5 * random();
      pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * (0.7 + 0.3 * k), pos.getZ(i) * k);
    }
    chunk.computeVertexNormals();
    const chunks = new THREE.InstancedMesh(chunk, new THREE.MeshStandardMaterial({ color: 0xe9e3d6, roughness: 0.85, metalness: 0, flatShading: true }), RING_CHUNKS);
    const data = [];
    for (let i = 0; i < RING_CHUNKS; i++) {
      // one of three in the A ring, where the camera stands, spread evenly all the way round; the others over all the rings
      const near = i % 3 === 0;
      const rr = near ? 2.03 + random() * 0.235 : ringRadius(random);
      const a = random() * Math.PI * 2;
      const size = (near ? 0.0022 : 0.0012) * Math.exp(random() * 2.3); // from small to big, most of them small
      data.push({ rr, a, y: (random() - 0.5) * (near ? 0.03 : 0.012), size, spin: new THREE.Vector3(random(), random(), random()).normalize(), turn: random() * 6 });
    }
    // the dust of tiny grains: points that glitter
    const grains = new Float32Array(RING_GRAINS * 3);
    const grainData = [];
    for (let i = 0; i < RING_GRAINS; i++) grainData.push([ringRadius(random), random() * Math.PI * 2, (random() - 0.5) * 0.02]);
    const grainGeometry = new THREE.BufferGeometry();
    grainGeometry.setAttribute("position", new THREE.BufferAttribute(grains, 3));
    const dust = new THREE.Points(grainGeometry, new THREE.PointsMaterial({ color: 0xfff6e6, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    dust.frustumCulled = false;
    chunks.frustumCulled = false;
    group.add(chunks, dust);
    // the haze at the edge of Saturn (in the space of the map, not of the turned group)
    const halo = atmosphereHalo(0xf2dcae, 0.35);
    halo.position.copy(saturn);
    const mesh = solar.bodies.find((b) => b.name === "Saturn").mesh; // as flattened and turned as the planet
    halo.scale.copy(mesh.getWorldScale(new THREE.Vector3())).multiplyScalar(mesh.geometry.parameters.radius * 1.012);
    halo.quaternion.copy(mesh.getWorldQuaternion(new THREE.Quaternion()));
    halo.material.uniforms.uSun.value.copy(solar.group.getWorldPosition(new THREE.Vector3()));
    // see-through bands over the rings with their names (their radii in radii of Saturn), shown for a moment
    const zones = [
      [1.239, 1.527, 0x6fc3ff, { en: "C ring", de: "C-Ring", ja: "C環", bg: "Пръстен C" }],
      [1.527, 1.95, 0xffc45e, { en: "B ring", de: "B-Ring", ja: "B環", bg: "Пръстен B" }],
      [1.95, 2.025, 0xff6f91, { en: "Cassini Division", de: "Cassini-Teilung", ja: "カッシーニの間隙", bg: "Деление на Касини" }],
      [2.025, 2.269, 0x7dffb0, { en: "A ring", de: "A-Ring", ja: "A環", bg: "Пръстен A" }],
      // the faint ones: D inside, F a narrow thread, G and E far outside (the F ring is drawn wider than it is)
      [1.11, 1.236, 0xb9a7ff, { en: "D ring (faint)", de: "D-Ring (schwach)", ja: "D環", bg: "Пръстен D" }],
      [2.308, 2.332, 0xffffff, { en: "F ring", de: "F-Ring", ja: "F環", bg: "Пръстен F" }],
      [2.754, 2.87, 0xffe08a, { en: "G ring (faint)", de: "G-Ring (schwach)", ja: "G環", bg: "Пръстен G" }],
      [2.987, 7.964, 0x8ab4ff, { en: "E ring (very wide)", de: "E-Ring (sehr breit)", ja: "E環", bg: "Пръстен E" }],
    ];
    const toPlanet = camAngle + Math.PI; // the names along the line from the camera towards Saturn, a little to the side
    const marks = zones.map(([r0, r1, color, name], i) => {
      const band = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 192), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      band.rotation.x = -Math.PI / 2;
      band.position.y = 0.02;
      group.add(band);
      for (const edge of [r0, r1]) {
        const rim = new THREE.Mesh(new THREE.RingGeometry(edge - 0.004, edge + 0.004, 192), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
        rim.position.z = 0.001;
        band.add(rim);
      }
      const label = labelSprite(name[lang] ?? name.en, 256);
      onDark(label, name[lang] ?? name.en);
      label.scale.multiplyScalar(1.45);
      label.material.color.set(color).lerp(new THREE.Color(0xffffff), 0.3);
      label.userData.always = true;
      const at = camAngle + (i % 2 ? 0.09 : -0.09);
      const rr = Math.min((r0 + r1) / 2, 3.15);
      label.position.copy(group.localToWorld(new THREE.Vector3(Math.cos(at) * rr, 0.06, Math.sin(at) * rr)));
      label.renderOrder = 10; // over the haze of the planet and the see-through bands
      return { band, label };
    });
    group.userData = { chunks, data, dust, grainData, marks, extraMarks: [halo, ...marks.map((m) => m.label)] };
    // the last stage: far out and from higher up, so the faint outer rings come into the picture
    group.userData.stage = (id) => {
      const all = id === "saturnringsall";
      if (all === !!group.userData.all) return;
      group.userData.all = all;
      const { saturn, r, inPlane, normal } = this.at;
      const far = r * (camera.aspect < 0.9 ? 12.5 : 9);
      flyToView(all ? { position: saturn.clone().addScaledVector(inPlane, far * 0.72).addScaledVector(normal, far * 0.7), target: saturn.clone() } : { position: eye.clone(), target: point.clone() }, 6000);
    };
    return group;
  },
  // everything goes round Saturn, the inner parts faster (as the planets round the Sun); each chunk tumbles. The rate is sped up.
  step(model, t) {
    const { chunks, data, dust, grainData, marks } = model.userData;
    // every 30 seconds: one ring after the other lights up, then all fade away
    const phase = t % 30;
    for (const [i, { band, label }] of marks.entries()) {
      // far out only the A ring and the faint outer ones are named, one above the other; the inner names would lie on one spot
      const all = model.userData.all;
      const on = all ? 1 : THREE.MathUtils.smoothstep(phase, 1 + i * 1.5, 2 + i * 1.5) * (1 - THREE.MathUtils.smoothstep(phase, 22, 24));
      label.center.y = all ? ({ 3: -0.5, 5: -2, 6: -3.5, 7: -7 })[i] ?? 0.5 : 0.5;
      const faint = i > 3 && i !== 5;
      band.material.opacity = (i === 7 ? 0.14 : faint ? 0.28 : 0.45) * on;
      for (const rim of band.children) rim.material.opacity = (faint ? 0.55 : 0.95) * on;
      band.visible = on > 0.02;
      label.visible = band.visible && !(all && ![3, 5, 6, 7].includes(i));
      if (all && i === 7) band.material.opacity = 0.09;
    }
    const m = new THREE.Matrix4();
    const qt = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    // radians per second here, seen from the camera, which rides along with the A ring where it stands: the chunks further in overtake it,
    // those further out fall behind, and the field round the camera stays in the picture
    const omega = (rr) => 0.05 * ((2 / rr) ** 1.5 - (2 / 2.15) ** 1.5);
    for (const [i, c] of data.entries()) {
      const a = c.a - t * omega(c.rr);
      v.set(Math.cos(a) * c.rr, c.y, Math.sin(a) * c.rr);
      qt.setFromAxisAngle(c.spin, c.turn + t * 0.3);
      s.setScalar(c.size);
      chunks.setMatrixAt(i, m.compose(v, qt, s));
    }
    chunks.instanceMatrix.needsUpdate = true;
    const p = dust.geometry.attributes.position.array;
    for (const [i, [rr, a0, y]] of grainData.entries()) {
      const a = a0 - t * omega(rr);
      p[i * 3] = Math.cos(a) * rr;
      p[i * 3 + 1] = y;
      p[i * 3 + 2] = Math.sin(a) * rr;
    }
    dust.geometry.attributes.position.needsUpdate = true;
  },
};

// ---- The Pillars of Creation (the discovery "pillars-of-creation", "view:pillars")
// In the Eagle Nebula, M16. Its place from SIMBAD (M 16, ICRS, J2000: RA 18h 18m 45.1s, Dec -13 deg 47 min 31 s), 6,500 light years away
// (ESA/Webb, ESA/Hubble). The camera stays near the Earth and looks there, as at the Crab Nebula. Three pillars of cool gas and dust as a
// volume (raymarching with 3D noise): dark, rust coloured trunks with bright edges where the light of the hot young stars above them falls,
// a bluish haze where their surface is heated and evaporates (ESA/Hubble), and the glowing gas behind. Every 30 seconds the picture turns
// from the look of Hubble in visible light to the look of Webb in near infrared and back: the pillars become semi-transparent, many more
// stars shine through, red young stars sit outside the pillars, and a crimson glow marks the jets and shocks (ESA/Webb). The shapes are an
// artist's picture after the famous photos, not a model of the real nebula; the slow turn shows that it is 3D. The caption says so.
const PILLARS = { ra: (18 + 18 / 60 + 45.1 / 3600) * 15, dec: -(13 + 47 / 60 + 31 / 3600), ly: 6500 };
const PILLARS_STEPS = IS_MOBILE ? 20 : 32;
const PILLARS_FRAGMENT = `
  uniform float uTime;
  uniform float uWebb;   // 0: the look of Hubble, 1: the look of Webb
  uniform vec3 uEye;
  varying vec3 vLocal;
  ${NOISE_GLSL}
  // one pillar: a leaning trunk from the floor (y = -1) up to its head, thinner towards the top, a rounder head
  float trunk(vec3 p, vec3 base, vec3 top, float r0, float r1) {
    vec3 ba = top - base;
    float h = clamp(dot(p - base, ba) / dot(ba, ba), 0.0, 1.0);
    float r = mix(r0, r1, h) + 0.04 * smoothstep(0.8, 1.0, h);
    return length(p - base - ba * h) - r;
  }
  float pillars(vec3 p) {
    float d = trunk(p, vec3(-0.42, -1.1, 0.05), vec3(-0.3, 0.62, -0.05), 0.2, 0.09);   // the tall one on the left
    d = min(d, trunk(p, vec3(0.05, -1.1, -0.1), vec3(0.12, 0.05, 0.0), 0.15, 0.08));  // the middle one
    d = min(d, trunk(p, vec3(0.48, -1.1, 0.1), vec3(0.42, -0.3, 0.12), 0.13, 0.08));  // the small one on the right
    if (d > 0.16) return d;   // far from every pillar: the fine structure (and its cost) is not needed
    // ragged surface, tendrils, slowly boiling away
    vec3 q = p * 6.0 + vec3(0.0, uTime * 0.01, 0.0);
    d += 0.07 * (noise(q) - 0.5) + 0.035 * (noise(q * 2.3 + 4.0) - 0.5) + 0.015 * (noise(q * 5.1 + 9.0) - 0.5) + 0.007 * (noise(q * 11.0 + 2.0) - 0.5);
    return d;
  }
  void main() {
    vec3 ro = uEye;
    vec3 rd = normalize(vLocal - uEye);
    float b = dot(ro, rd);
    float h = b * b - (dot(ro, ro) - 1.0);
    if (h < 0.0) discard;
    h = sqrt(h);
    float t0 = max(-b - h, 0.0);
    float t1 = -b + h;
    float dt = (t1 - t0) / float(${PILLARS_STEPS});
    float t = t0 + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 L = normalize(vec3(0.15, 1.0, 0.25));       // the light of the hot stars above
    vec3 col = vec3(0.0);
    float T = 1.0;                                    // how much light from behind still comes through
    for (int i = 0; i < ${PILLARS_STEPS}; i++) {
      vec3 p = ro + rd * t;
      float d = pillars(p);
      float inside = smoothstep(0.03, -0.03, d) * (1.0 - smoothstep(0.55, 0.98, length(p))) * smoothstep(-0.92, -0.5, p.y); // fading out downwards and at the edge of the volume
      float lit = d < 0.16 ? clamp((pillars(p + L * 0.05) - d) / 0.05, 0.0, 1.0) : 0.0;  // the side of the surface that faces the light
      float rim = exp(-abs(d) * 30.0) * lit;
      // the glowing gas round and behind the pillars, brighter higher up, nearer the stars
      float gas = (0.25 + 0.75 * smoothstep(-1.0, 0.8, p.y)) * (0.3 + 0.7 * noise(p * 2.2 + 3.0)) * exp(-pow(length(p * vec3(1.0, 0.8, 1.4)) / 0.62, 2.0));
      vec3 hubbleGas = mix(vec3(0.15, 0.32, 0.38), vec3(0.55, 0.45, 0.2), smoothstep(-0.2, 0.9, p.y + 0.3 * noise(p * 3.0)));
      vec3 webbGas = vec3(0.1, 0.12, 0.2);
      vec3 emit = mix(hubbleGas * 1.5, webbGas * 0.75, uWebb) * gas;
      // the bright edges: warm in the look of Hubble, with a bluish haze outside where the surface evaporates
      float haze = exp(-max(d, 0.0) * 18.0) * step(0.0, d) * lit;
      emit += mix(vec3(1.0, 0.72, 0.45), vec3(1.0, 0.6, 0.35), uWebb) * rim * 4.0;
      emit += vec3(0.35, 0.55, 0.9) * haze * (1.0 - uWebb) * 1.4;
      // the crimson glow of the jets and shocks near the heads of the second and third pillars (Webb)
      float shock = exp(-length((p - vec3(0.12, 0.08, 0.0)) * vec3(11.0, 18.0, 11.0))) + exp(-length((p - vec3(0.42, -0.26, 0.12)) * vec3(11.0, 18.0, 11.0)));
      emit += vec3(1.0, 0.08, 0.15) * shock * uWebb * 3.0 * (0.6 + 0.4 * noise(p * 12.0 + uTime * 0.05));
      // inside: dust that blocks the light, rust coloured and dark; half transparent in the infrared of Webb
      float sigma = inside * mix(22.0, 5.0, uWebb);
      vec3 dust = mix(vec3(0.32, 0.16, 0.08), vec3(0.55, 0.32, 0.18), uWebb) * inside * (0.3 + 0.7 * noise(p * 9.0));
      float env = exp(-pow(length(p) / 0.74, 4.0)) * (1.0 - smoothstep(0.8, 1.0, length(p))) * smoothstep(-0.95, -0.45, p.y); // everything fades out softly before the edge of the volume
      col += T * (emit + dust * mix(0.15 + 0.5 * lit, 0.4 + lit, uWebb)) * env * dt;
      T *= exp(-sigma * dt);
      if (T < 0.02) break;
      t += dt;
    }
    gl_FragColor = vec4(1.0 - exp(-col * 2.2), 1.0 - T);
  }`;
// young stars: points that shine through, and the red ones outside the pillars (Webb)
function pillarStars() {
  const random = mulberry(16);
  const n = 420;
  const position = new Float32Array(n * 3);
  const color = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const red = i < 40;
    const p = red
      ? [(random() - 0.5) * 1.3, -0.6 + random() * 1.2, 0.25 + random() * 0.3]
      : [(random() - 0.5) * 1.8, (random() - 0.5) * 1.8, (random() - 0.5) * 1.2];
    position.set(p, i * 3);
    color.set(red ? [1, 0.25, 0.15] : [0.85 + 0.15 * random(), 0.85 + 0.1 * random(), 1], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(color, 3));
  const material = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}
// a few bright stars with the six spikes that Webb's mirror gives every bright star in its pictures (ESA/Webb: the red young stars
// "often have diffraction spikes"); they show in the look of Webb
function spikeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const glow = g.createRadialGradient(64, 64, 0, 64, 64, 20);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "rgba(255,255,255,0.8)";
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + Math.PI / 2;
    const grad = g.createLinearGradient(64, 64, 64 + Math.cos(a) * 64, 64 + Math.sin(a) * 64);
    grad.addColorStop(0, "rgba(255,255,255,0.9)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.strokeStyle = grad;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(64, 64);
    g.lineTo(64 + Math.cos(a) * 64, 64 + Math.sin(a) * 64);
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}
function spikeStars() {
  const map = spikeTexture();
  const random = mulberry(2022);
  const group = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const red = i < 5;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: red ? 0xff5a3c : 0xdfe8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sprite.position.set(red ? (random() - 0.5) * 1.1 : (random() - 0.5) * 1.6, red ? -0.4 + random() * 0.9 : (random() - 0.5) * 1.5, 0.3 + random() * 0.3);
    sprite.scale.setScalar(red ? 0.07 + random() * 0.05 : 0.12 + random() * 0.08);
    group.add(sprite);
  }
  return group;
}
const PILLARS_LOOKS = {
  en: ["The look of Hubble: visible light", "The look of Webb: near infrared"],
  de: ["So sieht Hubble sie: sichtbares Licht", "So sieht Webb sie: nahes Infrarot"],
  ja: ["ハッブルの見え方：可視光", "ウェッブの見え方：近赤外線"],
  bg: ["Както ги вижда Хъбъл: видима светлина", "Както ги вижда Уеб: близка инфрачервена"],
};
EXHIBITS.pillars = {
  note: "pillarsNote",
  pixelRatio: 1, // soft clouds of gas: fewer pixels are hardly seen and save much work
  hideSolar: true, // the camera is near the Earth: the orbits of the map would cross the picture
  label: () => `${({ de: "Säulen der Schöpfung", ja: "創造の柱", bg: "Стълбовете на сътворението" })[lang] ?? "Pillars of Creation"} · ${fmt(PILLARS.ly, 0)} ${UI[lang].lightYears}`,
  place() {
    const point = skyPoint(PILLARS);
    // M16 lies in the bright band of the Milky Way. So that the pillars stand against darker sky, the camera looks at them from a turned
    // direction, away from the band (towards the south pole of the Galaxy; the north pole: RA 192.86, Dec +27.13)
    const eye = skyEye(point);
    const view = point.clone().sub(eye);
    const distance = view.length();
    const pole = skyPoint({ ra: 192.86, dec: 27.13, ly: 1000 }).normalize();
    view.normalize().multiplyScalar(Math.cos(55 * DEG)).addScaledVector(pole, -Math.sin(55 * DEG)).normalize();
    return { point, eye: point.clone().addScaledVector(view, -distance) };
  },
  build(point, eye) {
    const group = new THREE.Group();
    const cloud = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uWebb: { value: 0 }, uEye: { value: new THREE.Vector3() } },
        vertexShader: LOCAL_VERTEX,
        fragmentShader: PILLARS_FRAGMENT,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      })
    );
    const starsInside = pillarStars();
    const spikes = spikeStars();
    const turn = new THREE.Group(); // the slow turn round the upright axis
    turn.add(cloud, starsInside, spikes);
    group.add(turn);
    group.position.copy(point);
    group.scale.setScalar(point.distanceTo(eye) * Math.tan((IS_MOBILE ? 15 : 24) * DEG));
    group.lookAt(eye);
    const looks = (PILLARS_LOOKS[lang] ?? PILLARS_LOOKS.en).map((text) => {
      const label = labelSprite(text);
      label.position.copy(point);
      label.center.set(0.5, 9);
      label.visible = false;
      return label;
    });
    group.userData = { cloud, turn, starsInside, spikes, looks, extraMarks: looks };
    return group;
  },
  // 30 s round: Hubble, a soft change to Webb, Webb, a soft change back; the pillars turn slowly to and fro
  step(model, t, now) {
    const { cloud, turn, starsInside, spikes, looks } = model.userData;
    const f = REDUCED_MOTION ? 0 : t % 30;
    // "more to see" can hold one of the two (userData.manual)
    const webb = model.userData.manual ?? THREE.MathUtils.smoothstep(f, 11, 15) * (1 - THREE.MathUtils.smoothstep(f, 26, 30));
    cloud.material.uniforms.uWebb.value = webb;
    cloud.material.uniforms.uTime.value = now;
    starsInside.material.opacity = 0.25 + 0.75 * webb;
    for (const s of spikes.children) s.material.opacity = 0.15 + 0.85 * webb;
    turn.rotation.y = REDUCED_MOTION ? 0 : 0.35 * Math.sin(now * 0.05);
    setEye(cloud);
    looks[0].visible = webb < 0.3 && t > 1;
    looks[1].visible = webb > 0.7;
  },
};

// ---- Olympus Mons on Mars (the discovery "olympus-mons", "view:olympus")
// At Mars on the map: our own Mars with its real map (textures/mars.jpg), and on it the volcano as real 3D ground, seen from a little
// above, lit by the Sun from the side. A wide shield (27 km high, over 600 km across at the base, NASA, Viking 1 caption), ringed by a cliff
// up to 6 km high (same caption), with a caldera of several pits on top (USGS: six overlapping pits, about 65 x 80 km together). Beside it
// Mount Everest (8,848 m, NASA) at the same scale, for the size. The heights are drawn 4 times too high, or the volcano would look flat; the
// place on Mars and the shape of the pits are drawn freely. NASA's facts page gives more than 40 km from base to summit: the caption names
// both heights.
const OLYMPUS_STRETCH = 3; // how much higher than real the heights are drawn
const MARS_KM = 3390; // the radius of Mars in km, only to turn the heights above into parts of the radius (the picture is not to scale)
const MARS_SURFACE_FRAGMENT = `
  uniform sampler2D uMap;
  uniform vec3 uSun;
  uniform float uHazeReach; // how far the air lets one see clearly
  uniform vec3 uCentre;     // the middle of Mars in the world (to tell flat ground from steep)
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  ${NOISE_GLSL}
  vec3 hash3(vec3 p) { return vec3(hash(p), hash(p + 17.13), hash(p + 31.71)); }
  // small impact craters: a bowl with a raised rim, in cells of random places and sizes (many small, few big). Returns their height.
  float craters(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    float h = 0.0;
    for (int x = -1; x <= 1; x++)
    for (int y = -1; y <= 1; y++)
    for (int z = -1; z <= 1; z++) {
      vec3 g = vec3(float(x), float(y), float(z));
      vec3 o = hash3(i + g);
      float r = 0.12 + 0.3 * pow(hash(i + g + 7.7), 3.0);
      if (hash(i + g + 3.3) > 0.55) continue;       // not every cell has a crater
      float d = length(g + o - f) / r;
      h += (d < 1.0 ? (d * d - 1.0) * 0.5 : 0.0) + 0.22 * exp(-pow((d - 1.0) / 0.18, 2.0));
    }
    return h;
  }
  // the height of the fine relief: gentle rolling ground and craters at two sizes; it only tilts the light (no geometry)
  float relief(vec3 p, float cratered) {
    float h = fbm(p * 0.6) * 0.8 + fbm(p * 0.12 + 4.0) * 1.6; // rolling ground at two sizes
    ${IS_MOBILE ? "" : "if (cratered > 0.01) h += cratered * (0.5 * craters(p * 0.35) + 0.25 * craters(p * 1.3 + 9.0)); // not on phones: too heavy"}
    return h;
  }
  void main() {
    vec3 s = normalize(vLocal);
    vec2 uv = vec2(atan(s.z, -s.x) / 6.2831853 + 0.5, asin(clamp(s.y, -1.0, 1.0)) / 3.14159265 + 0.5);
    vec3 col = texture2D(uMap, uv).rgb;
    col = mix(vec3(dot(col, vec3(0.3, 0.55, 0.15))), col, 1.3) * vec3(1.05, 0.92, 0.85); // the butterscotch of Mars, a little warmer
    vec3 up = normalize(vWorld - uCentre);
    vec3 n = normalize(vNormalW);
    // steep ground: the cliff and the walls of the caldera
    float steep = 1.0 - smoothstep(0.93, 0.985, dot(n, up));
    // the fine relief, worked out on a grid of about 1 km (the map has 3,390 km to its radius): its slope tilts the normal. Details
    // smaller than a pixel fade out (fwidth), so nothing flickers in stripes
    vec3 p = s * 3400.0;
    float px = length(fwidth(p));
    float keep = 1.0 - smoothstep(0.5, 2.0, px);
    float cratered = 1.0 - steep;
    float e = 0.15;
    float h0 = relief(p, cratered);
    vec3 grad = vec3(relief(p + vec3(e, 0.0, 0.0), cratered) - h0, relief(p + vec3(0.0, e, 0.0), cratered) - h0, relief(p + vec3(0.0, 0.0, e), cratered) - h0) / e;
    grad -= up * dot(grad, up);                       // only the slope along the ground
    n = normalize(n - grad * 0.6 * keep);
    // the colour: the dust darker in the hollows of the craters, lighter on their rims; fine grain
    col *= 1.0 + 0.28 * clamp(h0 - 0.6, -1.0, 1.0) * keep;
    col *= 0.9 + 0.12 * noise(s * 9000.0) * keep + 0.06 * noise(s * 2500.0);
    // on the cliff: bands of old lava a little darker and redder than the dust, and rubble; soft, wide bands (no fine stripes)
    float band = 0.5 + 0.5 * sin(length(vLocal) * 2600.0 + fbm(s * 300.0) * 5.0);
    vec3 rock = col * vec3(0.88, 0.78, 0.72) * (0.88 + 0.18 * band) * (0.9 + 0.2 * noise(s * 4000.0));
    col = mix(col, rock, steep * 0.8);
    // the colours as the spacecraft photos show Mars (as the globe in the map): butterscotch and orange, a little more contrast
    {
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(lum), col, 1.1) * vec3(1.05, 1.0, 0.92);
      col = max((col - 0.1) * 1.15 + 0.1, 0.0);
    }
    vec3 L = normalize(uSun - vWorld);
    vec3 V = normalize(cameraPosition - vWorld);
    // a soft edge between day and night
    float cs = dot(n, L);
    float diff = mix(smoothstep(-0.05, 0.3, cs) * 0.2, pow(max(cs, 0.0), 0.95), smoothstep(0.0, 0.25, cs));
    // the shadows are not black: the dusty sky of Mars lights them a little, warm (a soft fill from above)
    float sky = 0.5 + 0.5 * dot(n, up);
    vec3 lit = col * (diff * 1.05 + 0.04) + col * vec3(0.16, 0.12, 0.1) * sky;
    // dust in the thin air: the further away, the more the ground fades into a butterscotch haze (only where the Sun shines)
    float far = 1.0 - exp(-distance(cameraPosition, vWorld) / uHazeReach);
    lit = mix(lit, vec3(0.78, 0.55, 0.38) * (diff * 0.9 + 0.05), far * 0.55);
    // the thin dusty air: a pale butterscotch haze at the edge of the planet
    lit += vec3(0.85, 0.6, 0.42) * pow(1.0 - max(dot(n, V), 0.0), 5.0) * smoothstep(-0.2, 0.4, dot(n, L)) * 0.35;
    gl_FragColor = vec4(lit, 1.0);
  }`;
// a value noise for the ground made in JavaScript (the heights are made once, on the CPU)
function groundNoise(x, y, seed) {
  const h = (i, j) => {
    const s = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const i = Math.floor(x), j = Math.floor(y);
  const fx = x - i, fy = y - j;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return h(i, j) * (1 - ux) * (1 - uy) + h(i + 1, j) * ux * (1 - uy) + h(i, j + 1) * (1 - ux) * uy + h(i + 1, j + 1) * ux * uy;
}
// the height of the ground in radii of Mars at a point (u, v) of the patch, in the units of the half width of the volcano
function olympusHeight(u, v) {
  // An uneven shield (after the shaded relief of the NASA laser altimeter maps and the Viking pictures): its summit with the caldera lies
  // off the middle, so one side climbs long and gently and the other shorter and steeper; the outline of the base is lobed and ragged;
  // the cliff round the base is high on some sides, low on others, and on one side lava has spilled over it onto the plains in a broad
  // apron; broad swells on the flanks, lava flows running down them, and beyond the cliff on one side ridged ground. Heights drawn
  // OLYMPUS_STRETCH times too high.
  const H = (27 / MARS_KM) * OLYMPUS_STRETCH;
  // the outline of the base: lobed, longer one way, ragged
  const edgeAt = (ang) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    return 1 + 0.08 * Math.sin(2 * ang + 0.6) + 0.03 * Math.sin(3 * ang + 2.1) + 0.24 * (shapeNoise(c * 1.2 + 5, s * 1.2, 0.5, 7) - 0.5) + 0.1 * (shapeNoise(c * 3, s * 3, 1.5, 19) - 0.5) + 0.06 * (shapeNoise(c * 7, s * 7, 2, 8) - 0.5);
  };
  const a = Math.atan2(v, u);
  const rho = Math.hypot(u, v) / edgeAt(a);
  // the summit (the caldera) lies off the middle
  const sx = -0.2, sy = 0.14;
  const as = Math.atan2(v - sy, u - sx);
  const toEdge = edgeAt(as) - (sx * Math.cos(as) + sy * Math.sin(as)); // from the summit to the edge, roughly, in that direction
  const rs = Math.min(1, Math.hypot(u - sx, v - sy) / toEdge);
  // the cliff: high on some sides, low on others; where lava spilled over (round the direction 0.6 rad) almost none
  const spill = smoothCpu(0.75, 0.97, Math.cos(a - 0.6));
  const cliff = (0.08 + 0.22 * shapeNoise(Math.cos(a) * 1.2 + 2, Math.sin(a) * 1.2, 4, 9)) * (1 - 0.85 * spill);
  let h;
  if (rho < 1) {
    h = H * (cliff + (1 - cliff) * (1 - rs ** 1.25));
    // broad swells and hollows on the flanks
    h += H * 0.1 * (shapeNoise(u * 1.6 + 7, v * 1.6, 1, 18) - 0.5) * (1 - rs * 0.6);
    // lava flows: long tongues running down from the summit, uneven, broken up (not a regular fan)
    const wander = 14 * shapeNoise(u * 2.2, v * 2.2, 1, 10) + 5 * shapeNoise(u * 7, v * 7, 2, 14);
    const tongue = Math.abs(Math.sin(as * 38 + wander + rs * 6)) - 0.5;
    const where = shapeNoise(u * 5 + 3, v * 5, 4, 15);
    h += H * 0.007 * tongue * smoothCpu(0.35, 0.75, where) * smoothCpu(0.2, 0.6, rs);
  } else {
    // the cliff falls steeply, with a short slope of rubble; where lava spilled over, a broad apron runs out onto the plains instead
    // a steep but smooth fall (no kink at its top or foot), then a short concave slope of rubble
    const fall = (rho - 1) / 0.03;
    h = fall < 1 ? H * cliff * (1 - smoothCpu(0, 1, fall)) * (1 - 0.06 * fall) + H * cliff * 0.06 * fall : H * cliff * 0.06 * Math.max(0, 1 - (fall - 1) / 3) ** 2;
    h += H * 0.05 * spill * Math.max(0, 1 - (rho - 1) / 0.35) ** 2;
    // the ridged ground on the far side, in lobes that fade outwards
    const side = smoothCpu(0.3, 0.9, Math.cos(a - 2.4));
    const ridges = Math.abs(Math.sin(rho * 90 + 6 * shapeNoise(u * 4, v * 4, 3, 11))) - 0.5;
    h += H * 0.02 * side * ridges * Math.max(0, 1 - (rho - 1) / 0.7) * smoothCpu(1.0, 1.06, rho);
  }
  // the caldera at the summit: overlapping pits with flat floors and steep walls, about 65 x 80 km together (USGS)
  const pits = [[0.0, 0.0, 0.075, 0.07], [0.065, 0.025, 0.05, 0.1], [-0.055, 0.035, 0.05, 0.05], [0.015, -0.06, 0.055, 0.085], [-0.045, -0.045, 0.04, 0.06], [0.08, -0.04, 0.035, 0.04]];
  for (const [x, y, r, depth] of pits) {
    const d = Math.hypot(u - sx - x, v - sy - y);
    h -= H * depth * (1 - smoothCpu(r * 0.88, r, d));
  }
  // rough ground everywhere
  h += H * 0.006 * (shapeNoise(u * 40, v * 40, 1, 12) - 0.5) + H * 0.003 * (shapeNoise(u * 120, v * 120, 3, 13) - 0.5);
  return h;
}
const smoothCpu = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// The look back at Olympus Mons, on a button: lava from small vents on the western flank runs downhill, crusts over and goes dark.
// ESA: lava from several small vents possibly as recently as two million years ago (crater counts). Where the vents and the flows lie and
// how they look is drawn freely; the days or years of a real flow are squeezed into 18 seconds.
const LAVA_FRAGMENT = `
  uniform float uFront;  // how far down the flows have come, 0 to 1
  uniform float uFade;
  uniform float uTime;
  varying vec2 vUv;      // x along the flow, y across it
  ${NOISE_GLSL}
  void main() {
    float across = abs(vUv.y * 2.0 - 1.0) + (noise(vec3(vUv.x * 30.0, vUv.y * 3.0, 1.0)) - 0.5) * 0.5;
    // the toe: each flow narrows to a rounded, lobed tongue instead of ending in a straight cut
    float ragged = noise(vec3(vUv.x * 9.0, vUv.y * 5.0, 11.0)) * 0.09;
    float tip = clamp((uFront - vUv.x - ragged * uFront) / 0.24, 0.0, 1.0);
    across /= max(sqrt(tip * (2.0 - tip)), 0.001);
    if (tip <= 0.0 || across > 0.95) discard;
    float run = vUv.x - uTime * 0.07;                       // everything drifts downhill, without end
    float warp = noise(vec3(run * 14.0, vUv.y * 4.0, 3.0));
    float plates = noise(vec3(run * 24.0 + warp * 1.6, vUv.y * 6.0 + warp, 0.0));
    float crack = pow(1.0 - abs(plates - 0.5) * 2.0, 5.0);   // the glowing joints between the plates of crust
    float fine = pow(1.0 - abs(noise(vec3(run * 60.0, vUv.y * 13.0, 7.0)) - 0.5) * 2.0, 6.0);
    float surge = pow(0.5 + 0.5 * sin(run * 26.0), 6.0);     // waves of fresh lava
    float channel = 1.0 - smoothstep(0.0, 0.55, across);     // hottest in the middle
    float front = exp(-(uFront - vUv.x) * 16.0) * (1.0 - smoothstep(0.97, 1.0, uFront) * 0.6);
    float heat = 0.12 + crack * 0.85 + fine * 0.3 + channel * (0.25 + 0.7 * surge) + front * 0.9 + (1.0 - vUv.x) * 0.25 - across * 0.35;
    vec3 col = mix(vec3(0.07, 0.03, 0.025), vec3(0.55, 0.04, 0.0), smoothstep(0.1, 0.45, heat));
    col = mix(col, vec3(1.0, 0.36, 0.0), smoothstep(0.45, 0.8, heat));
    col = mix(col, vec3(1.0, 0.86, 0.35), smoothstep(0.85, 1.25, heat));
    col = mix(col, vec3(1.0, 0.98, 0.85), smoothstep(1.3, 1.6, heat));
    col = mix(col, col * vec3(0.55, 0.38, 0.35), smoothstep(0.62, 1.0, vUv.x));   // far from the vent it has cooled
    gl_FragColor = vec4(col * 1.15, uFade * (1.0 - smoothstep(0.55, 0.95, across)) * (1.0 - 0.45 * smoothstep(0.75, 1.0, vUv.x)));
  }`;
function olympusLava(centre, east, north, half) {
  const group = new THREE.Group(); // in the space of the planet (radius 1), like the volcano
  const material = new THREE.ShaderMaterial({
    uniforms: { uFront: { value: 0 }, uFade: { value: 0 }, uTime: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: LAVA_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const at = (u, v) => centre.clone().addScaledVector(east, u * half).addScaledVector(north, v * half).normalize().multiplyScalar(1 + olympusHeight(u, v) + 0.0035);
  const glowMap = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255, 240, 180, 1)");
    grad.addColorStop(0.3, "rgba(255, 120, 20, 0.7)");
    grad.addColorStop(1, "rgba(255, 60, 0, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const vents = [];
  // each flow: where it starts (distance from the summit), its direction (180 degrees is west), its length and width
  for (const [r0, deg, length, width, bend] of [[0.2, 200, 0.7, 0.1, 1], [0.24, 226, 0.78, 0.13, -1], [0.22, 252, 0.7, 0.09, 1], [0.4, 183, 0.5, 0.07, -1], [0.46, 238, 0.45, 0.08, 1]]) {
    const a = deg * DEG;
    const positions = [];
    const uvs = [];
    const index = [];
    const steps = 70;
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      const r = r0 + length * k;
      const turn = a + bend * 0.09 * Math.sin(k * 7) * k + 0.03 * Math.sin(k * 19 + deg);
      const w = width * (0.45 + 0.75 * Math.sin(Math.min(1, k * 1.1) * Math.PI * 0.62));
      for (const side of [-1, 0, 1]) {
        const p = at(-0.2 + Math.cos(turn) * r - (Math.sin(turn) * side * w) / 2, 0.14 + Math.sin(turn) * r + (Math.cos(turn) * side * w) / 2);
        positions.push(p.x, p.y, p.z);
        uvs.push(k, (side + 1) / 2);
      }
      if (i < steps) for (const j of [0, 1]) index.push(i * 3 + j, i * 3 + j + 3, i * 3 + j + 1, i * 3 + j + 1, i * 3 + j + 3, i * 3 + j + 4);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(index);
    group.add(new THREE.Mesh(geometry, material));
    const vent = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    vent.position.copy(at(-0.2 + Math.cos(a) * r0, 0.14 + Math.sin(a) * r0)).multiplyScalar(1.001);
    group.add(vent);
    vents.push(vent);
  }
  // every vent spurts in its own time; glowing drops, flying rocks and a light smoke
  const random = mulberry(5);
  const beats = vents.map(() => ({ period: 1.7 + random() * 2.6, shift: random() * 5, power: 0.6 + random() * 0.6 }));
  const drops = Array.from({ length: IS_MOBILE ? 320 : 900 }, (_, i) => ({ vent: i % vents.length, late: random() * 0.45, x: random() - 0.5, y: random() - 0.5, high: 0.3 + random() * 0.7, life: 0.8 + random() * 0.7 }));
  const dropGeometry = new THREE.BufferGeometry();
  dropGeometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(drops.length * 3), 3));
  const spray = new THREE.Points(dropGeometry, new THREE.PointsMaterial({ map: glowMap, color: 0xffb050, size: 1, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  spray.frustumCulled = false;
  group.add(spray);
  const stone = new THREE.IcosahedronGeometry(1, 0);
  const corners = stone.attributes.position;
  for (let i = 0; i < corners.count; i++) {
    const k = 0.7 + 0.6 * shapeNoise(corners.getX(i) * 3, corners.getY(i) * 3, corners.getZ(i) * 3, 4);
    corners.setXYZ(i, corners.getX(i) * k, corners.getY(i) * k, corners.getZ(i) * k);
  }
  const stones = Array.from({ length: IS_MOBILE ? 40 : 90 }, (_, i) => ({ vent: i % vents.length, late: random() * 0.35, x: random() - 0.5, y: random() - 0.5, high: 0.4 + random() * 0.9, life: 1.3 + random() * 1.1, size: 0.05 + random() ** 2 * 0.12, spin: new THREE.Vector3(random(), random(), random()).normalize() }));
  const rocks = new THREE.InstancedMesh(stone, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }), stones.length);
  rocks.frustumCulled = false;
  group.add(rocks);
  const smokeMap = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.75)");
    grad.addColorStop(0.55, "rgba(255, 255, 255, 0.35)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const ash = Array.from({ length: vents.length * 11 }, (_, i) => {
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeMap, color: i % 3 ? 0xb7a79c : 0x7d6b62, transparent: true, opacity: 0, depthWrite: false }));
    puff.userData = { vent: i % vents.length, phase: Math.floor(i / vents.length) / 11 + random() * 0.09, pace: 0.07 + random() * 0.06, x: random() - 0.5, y: random() - 0.5 };
    group.add(puff);
    return puff;
  });
  group.userData = { material, vents, beats, drops, spray, stones, rocks, ash, size: half * 0.13, east, north };
  group.visible = false;
  return group;
}
EXHIBITS.olympus = {
  note: "olympusNote",
  pixelRatio: 1,
  hideSolar: true, // our own Mars stands there, much closer than the map would draw it
  label: () => "Olympus Mons",
  place() {
    const body = solar.bodies.find((b) => b.name === "Mars");
    const mars = body.mesh.getWorldPosition(new THREE.Vector3());
    const sun = solar.group.getWorldPosition(new THREE.Vector3());
    const R = body.mesh.geometry.parameters.radius * body.mesh.getWorldScale(new THREE.Vector3()).x * 1.02;
    const toSun = sun.clone().sub(mars).normalize();
    const side = toSun.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    // the volcano a little round from the Sun, so its cliff and caldera throw shadows
    const centre = toSun.clone().multiplyScalar(0.45).addScaledVector(side, 0.85).add(new THREE.Vector3(0, 0.3, 0)).normalize();
    const top = mars.clone().addScaledVector(centre, R);
    const east = new THREE.Vector3(0, 1, 0).cross(centre).normalize();
    const north = centre.clone().cross(east);
    // from above at a slant, as in the pictures of the probes: the whole shield, its cliff and its caldera in view
    const eye = top.clone().addScaledVector(centre, R * 0.15).addScaledVector(north, -R * 0.29).addScaledVector(east, R * 0.08);
    this.at = { mars, R, centre, east, north, sun };
    return { point: top.clone().addScaledVector(north, -R * 0.03), eye };
  },
  build(point, eye) {
    const { mars, R, centre, east, north, sun } = this.at;
    const group = new THREE.Group();
    const map = textureLoader.load("textures/mars.jpg");
    const material = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: map }, uSun: { value: sun }, uHazeReach: { value: R * 0.5 }, uCentre: { value: mars.clone() } },
      vertexShader: ROCKY_VERTEX,
      fragmentShader: MARS_SURFACE_FRAGMENT,
    });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), material);
    planet.position.copy(mars);
    planet.scale.setScalar(R);
    // the volcano: a patch of ground on the sphere round its centre, raised by olympusHeight (in the sphere's own units, so the map fits)
    const half = 300 / MARS_KM; // the half width of the volcano in radians (over 600 km at the base)
    const reach = 1.7; // the patch reaches 1.7 times the half width, the plains round it included
    // a net of rings and spokes, close together where the shape changes (the caldera, the cliff) and wide on the plains
    const around = IS_MOBILE ? 360 : 720;
    const rings = [];
    for (let rho = 0; rho < reach; ) {
      rings.push(rho);
      const fine = rho < 0.2 || (rho > 0.82 && rho < 1.18);
      rho += (fine ? 0.0058 : 0.0135) * (IS_MOBILE ? 2 : 1);
    }
    rings.push(reach);
    const positions = new Float32Array(rings.length * (around + 1) * 3);
    const index = [];
    const dir = new THREE.Vector3();
    for (const [j, rho] of rings.entries()) {
      // the patch lies a hair above the sphere and sinks softly under it towards its edge, so no seam shows on the plains
      const lift = 0.0004 * (1 - 2 * smoothCpu(reach * 0.8, reach, rho));
      for (let i = 0; i <= around; i++) {
        const turn = ((i % around) / around) * Math.PI * 2;
        const u = Math.cos(turn) * rho, v = Math.sin(turn) * rho;
        const h = rho < reach ? olympusHeight(u, v) : 0;
        dir.copy(centre).addScaledVector(east, u * half).addScaledVector(north, v * half).normalize().multiplyScalar(1 + h + lift);
        positions.set([dir.x, dir.y, dir.z], (j * (around + 1) + i) * 3);
        if (i < around && j < rings.length - 1) {
          const a = j * (around + 1) + i;
          index.push(a, a + around + 1, a + 1, a + 1, a + around + 1, a + around + 2);
        }
      }
    }
    const ground = new THREE.BufferGeometry();
    ground.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    ground.setIndex(index);
    ground.computeVertexNormals();
    const volcano = new THREE.Mesh(ground, material);
    volcano.position.copy(mars);
    volcano.scale.setScalar(R);
    // Mount Everest at the same scale, on the plain beside it: 8,848 m (NASA), drawn just as much too high
    const everestH = (8.848 / MARS_KM) * OLYMPUS_STRETCH * R;
    // a mountain of rock with a rounded summit and a little snow on top, gently uneven
    const outline = Array.from({ length: 25 }, (_, i) => {
      const up = i / 24;
      return new THREE.Vector2(everestH * 1.7 * (0.65 * (1 - up) ** 1.2 + 0.35 * Math.sqrt(1 - up * up)), (up - 0.5) * everestH);
    });
    const peak = new THREE.LatheGeometry(outline, 64);
    const pp = peak.attributes.position;
    const colours = new Float32Array(pp.count * 3);
    for (let i = 0; i < pp.count; i++) {
      const y = pp.getY(i) / everestH + 0.5; // 0 at the foot, 1 at the top
      const k = 1 + 0.2 * (shapeNoise(pp.getX(i) * 6 / everestH, pp.getY(i) * 6 / everestH, pp.getZ(i) * 6 / everestH, 21) - 0.5);
      pp.setXYZ(i, pp.getX(i) * k, pp.getY(i) * (0.94 + 0.08 * k), pp.getZ(i) * k);
      const snowy = y + (k - 1) * 1.8 > 0.86 ? 1 : 0;
      const c = snowy ? [0.92, 0.93, 0.95] : [0.42 + 0.08 * k, 0.38 + 0.06 * k, 0.35 + 0.05 * k];
      colours.set(c, i * 3);
    }
    peak.setAttribute("color", new THREE.BufferAttribute(colours, 3));
    peak.computeVertexNormals();
    const everest = new THREE.Mesh(peak, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    const foot = centre.clone().addScaledVector(east, half * 1.3).addScaledVector(north, -half * 0.55).normalize();
    everest.position.copy(mars).addScaledVector(foot, R + everestH / 2);
    everest.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), foot);
    const light = new THREE.DirectionalLight(0xfff0dc, 2.4);
    light.position.copy(sun);
    light.target = everest;
    const everestLabel = labelSprite("Mount Everest");
    everestLabel.position.copy(everest.position);
    everestLabel.center.set(0.5, -1.4);
    const halo = atmosphereHalo(0xf6d2a8, 0.45); // the thin dusty air of Mars against space
    halo.position.copy(mars);
    halo.scale.setScalar(R * 1.007);
    halo.material.uniforms.uSun.value.copy(sun);
    const lava = olympusLava(centre, east, north, half);
    lava.position.copy(mars);
    lava.scale.setScalar(R);
    const then = labelSprite(({ de: "Vor etwa 2 Millionen Jahren (künstlerisch)", ja: "約200万年前（想像図）", bg: "Преди около 2 милиона години (художествено)" })[lang] ?? "About 2 million years ago (artist's picture)", 512);
    then.position.copy(point);
    then.center.set(0.5, 3);
    then.visible = false;
    group.add(planet, volcano, everest, halo, light, lava);
    const play = ({ de: "▶ Vor 2 Millionen Jahren", ja: "▶ 200万年前を見る", bg: "▶ Преди 2 милиона години" })[lang] ?? "▶ 2 million years ago";
    const stop = ({ de: "■ Stopp", ja: "■ 停止", bg: "■ Стоп" })[lang] ?? "■ Stop";
    // one button: it starts the eruption, which then goes on until the button is pressed again; then it fades away
    const button = {
      text: play,
      press: (event) => {
        const data = group.userData;
        const running = data.erupted !== null && data.stopped === null;
        if (running) data.stopped = performance.now();
        else {
          data.erupted = performance.now();
          data.stopped = null;
        }
        event.currentTarget.textContent = running ? play : stop;
      },
    };
    group.userData = { lava, then, button, erupted: null, stopped: null, want: "olympus", extraMarks: [everestLabel, then], near: R * 0.004 }; // the ground is close below the camera
    // the story moves the camera: to the cliff at the foot and into the caldera, then back; at "is it active" the old eruption starts
    const place = (u, v, high) => mars.clone().addScaledVector(centre.clone().addScaledVector(east, u * half).addScaledVector(north, v * half).normalize(), R * (1 + olympusHeight(u, v)) + high * half * R);
    let tour = [];
    let nearest = 0;
    const press = (on) => {
      const data = group.userData;
      if ((data.erupted !== null && data.stopped === null) !== on) document.getElementById("exhibit-button")?.click();
    };
    group.userData.stage = (id) => {
      const data = group.userData;
      if (id === data.want) return;
      data.want = id;
      tour.forEach(clearTimeout);
      tour = [];
      const alive = () => exhibit?.model === group && data.want === id;
      const home = (ms) => flyToView({ position: eye.clone(), target: point.clone() }, ms);
      press(false);
      if (id !== "olympusfoot") {
        if (nearest) controls.minDistance = nearest;
        // the lava waits until the text has come to the flows of about 2 million years ago
        if (id === "olympuslava") tour = [setTimeout(() => alive() && press(true), 7000)];
        return home(3000);
      }
      nearest ||= controls.minDistance;
      controls.minDistance = R * half * 0.2;
      flyToView({ position: place(-1.45, -0.55, 0.28), target: place(-0.92, -0.12, 0) }, 4500);
      tour = [
        setTimeout(() => alive() && flyToView({ position: place(0.05, -0.55, 0.5), target: place(0, 0.02, 0) }, 4500), 8000),
        setTimeout(() => alive() && home(4000), 17000),
      ];
    };
    return group;
  },
  // after the button the lava runs down and keeps flowing; after "stop" everything fades away in 3 s
  step(model) {
    const { lava, then, erupted, stopped } = model.userData;
    const now = performance.now();
    const fade = erupted === null ? 0 : Math.min(1, (now - erupted) / 800) * (stopped === null ? 1 : Math.max(0, 1 - (now - stopped) / 3000));
    lava.visible = then.visible = fade > 0;
    if (!lava.visible) return;
    const t = REDUCED_MOTION ? 12 : (now - erupted) / 1000;
    const { material, vents, beats, drops, spray, stones, rocks, ash, size, east, north } = lava.userData;
    material.uniforms.uTime.value = t;
    material.uniforms.uFront.value = THREE.MathUtils.smoothstep(t, 0.3, 10);
    material.uniforms.uFade.value = fade;
    // the beat of a vent: the time since its last spurt began, and how strong that spurt is (each one different)
    const beat = (v, late) => {
      const { period, shift, power } = beats[v];
      const x = t + shift - late;
      const n = Math.floor(x / period);
      const chance = Math.abs(Math.sin(n * 12.9898 + v * 78.233) * 43758.5453) % 1;
      return { age: x - n * period, force: power * (0.35 + 0.85 * chance) };
    };
    for (const [i, vent] of vents.entries()) {
      const { age, force } = beat(i, 0);
      const burst = REDUCED_MOTION ? 0 : force * Math.exp(-age * 3);
      vent.material.opacity = fade * Math.min(1, 0.65 + burst);
      vent.scale.setScalar(size * (0.9 + 1.1 * burst + (REDUCED_MOTION ? 0 : 0.1 * Math.sin(t * 17 + i))));
    }
    const up = new THREE.Vector3();
    const p = new THREE.Vector3();
    // a thing thrown out at the spurt of its vent: up and out, then back down; null once it has landed
    const thrown = (d, reach, wide) => {
      const { age, force } = beat(d.vent, d.late);
      const k = age / d.life;
      if (k >= 1) return null;
      const from = vents[d.vent].position;
      up.copy(from).normalize();
      p.copy(from).addScaledVector(up, size * reach * force * d.high * 4 * k * (1 - k)).addScaledVector(east, size * d.x * k * wide * force).addScaledVector(north, size * d.y * k * wide * force);
      return k;
    };
    const array = spray.geometry.attributes.position.array;
    for (const [i, d] of drops.entries()) {
      if (thrown(d, 2.3, 1.8) === null) p.set(0, 0, 0); // inside the planet: not seen
      array.set([p.x, p.y, p.z], i * 3);
    }
    spray.geometry.attributes.position.needsUpdate = true;
    spray.material.size = size * lava.scale.x * 0.17;
    spray.material.opacity = fade;
    const matrix = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const colour = new THREE.Color();
    for (const [i, d] of stones.entries()) {
      const k = thrown(d, 2.1, 3.4);
      turn.setFromAxisAngle(d.spin, t * 5 + i);
      scale.setScalar(k === null ? 0 : size * d.size);
      rocks.setMatrixAt(i, matrix.compose(p, turn, scale));
      rocks.setColorAt(i, colour.setRGB(1, 0.55, 0.12).lerp(new THREE.Color(0x4a1e10), Math.min(1, (k ?? 1) * 0.95))); // cooling as it flies
    }
    rocks.instanceMatrix.needsUpdate = true;
    rocks.instanceColor.needsUpdate = true;
    rocks.material.opacity = fade;
    for (const puff of ash) {
      const { vent, phase, pace, x, y } = puff.userData;
      const k = (t * pace + phase) % 1;
      const from = vents[vent].position;
      up.copy(from).normalize();
      puff.position.copy(from).addScaledVector(up, size * (0.4 + 3.4 * k)).addScaledVector(east, size * (2.6 * k * k + x * k)).addScaledVector(north, size * (y * k * 1.5 + 0.3 * Math.sin(k * 7 + vent)));
      puff.scale.setScalar(size * (0.35 + 1.9 * k));
      puff.material.opacity = fade * 0.3 * Math.min(1, k * 6) * (1 - k) * Math.min(1, t / 3);
    }
  },
};

// ---- Halley's Comet and Giotto (the discovery "halley", "view:halley")
// Halley where the JPL elements of the map (orbits.json) put it on 14 March 1986, the day Giotto flew past (ESA). Its nucleus, 15 by 8 km
// (NASA), one of the darkest bodies of the Solar System (albedo 0.03, NASA): a dark lumpy potato lit by the Sun. Bright jets of gas and
// dust spring from its lit side (ESA), a glowing coma round it, and two tails away from the Sun: a broad curved one of dust, yellowish,
// and a straight thin blue one of gas. The tails and the coma are not described on the sources: an artist's picture after the usual look
// of comets. Every 30 seconds Giotto flies past (596 km from the nucleus, ESA; here much closer, not to scale). The caption says so.
const HALLEY_JD = 2446503.5; // 14 March 1986
const HALLEY_PARTICLES = IS_MOBILE ? { dust: 4500, ion: 2800, jet: 600 } : { dust: 10000, ion: 6000, jet: 1350 }; // the jets a third of what they were: they sprayed too strongly
const COMA_FRAGMENT = `
  uniform float uTime;
  uniform vec3 uAnti;    // away from the Sun, in the space of the coma
  ${VOLUME_RAY_GLSL}
  ${NOISE_GLSL}
  void main() {
    vec3 ro, rd;
    float t0, t1;
    if (!volumeRay(ro, rd, t0, t1)) discard;
    const int STEPS = ${VOLUME_STEPS};
    float dt = (t1 - t0) / float(STEPS);
    float t = t0 + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 col = vec3(0.0);
    for (int i = 0; i < STEPS; i++) {
      vec3 p = ro + rd * t;
      vec3 q = p - uAnti * 0.25 * max(dot(p, uAnti), 0.0);   // drawn out a little away from the Sun
      float r = length(q);
      float d = 0.012 / (r * r + 0.004) * (1.0 - smoothstep(0.6, 1.0, length(p)));
      d *= 0.75 + 0.5 * noise(p * 6.0 + uTime * 0.03);
      col += mix(vec3(0.75, 0.95, 1.0), vec3(0.55, 0.8, 1.0), smoothstep(0.0, 0.6, r)) * d * dt * 0.32;
      t += dt;
    }
    gl_FragColor = vec4(1.0 - exp(-col * 1.2), 1.0);
  }`;
// the particles of the jets and the tails: their places come from their age in the shader, nothing is moved on the CPU
const COMET_PARTICLE_VERTEX = `
  attribute vec4 aSeed;   // four random numbers
  attribute float aKind;  // 0 dust tail, 1 gas tail, 2 jet
  uniform float uTime;
  uniform float uScale;
  uniform vec3 uAnti;
  uniform vec3 uBack;     // backwards along the orbit (the dust tail bends that way)
  uniform vec3 uSunward;
  varying vec3 vColor;
  varying float vFade;
  vec3 across(vec3 a, vec4 s) {
    vec3 x = normalize(cross(a, abs(a.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
    vec3 y = cross(a, x);
    float ang = s.x * 6.2831853;
    return (x * cos(ang) + y * sin(ang)) * sqrt(s.y);
  }
  float rnd(float s) { return fract(sin(s * 91.345 + 3.7) * 43758.5453); }
  void main() {
    // every particle has its own speed and its own life, so they do not move in step
    float own = rnd(aSeed.x * 17.0 + aSeed.y * 3.0);
    float speed = 0.55 + 0.9 * rnd(aSeed.z * 13.0 + aSeed.w);
    float life = (aKind < 0.5 ? 14.0 : aKind < 1.5 ? 6.0 : 3.2) * (0.6 + 0.8 * own);
    float age = fract(uTime / life + aSeed.w);
    vec3 p;
    float size;
    float burst = 1.0;
    if (aKind < 0.5) {
      p = (uAnti * 170.0 + uBack * 60.0) * age * age * speed + across(uAnti, aSeed) * (0.8 + age * 12.0);
      vColor = vec3(1.0, 0.8, 0.48) * 1.15; // the dust: golden
      size = 1.9;
    } else if (aKind < 1.5) {
      p = normalize(uAnti - uBack * 0.12) * age * 220.0 * speed + across(uAnti, aSeed) * (0.4 + age * 2.0) + across(uAnti, aSeed.yzxw) * sin(age * 18.0 + uTime * (0.5 + own)) * age * 3.0;
      vColor = vec3(0.32, 0.62, 1.0) * 1.9; // the gas: blue
      size = 1.9;
    } else {
      // jets only from the lit side: a few sources near the point under the Sun, each a narrow, flickering fan; the light of the Sun
      // soon pushes the dust back, so every jet bends round into the tail
      float k = floor(aSeed.z * 4.0);
      vec4 src = vec4(rnd(k + 1.0), 0.25 + 0.5 * rnd(k + 7.0), 0.0, 0.0);
      vec3 axis = normalize(uSunward + across(uSunward, src) * 0.75);
      vec3 dir = normalize(axis + across(axis, aSeed) * (0.12 + 0.12 * own));
      float travel = age * 7.0 * speed;
      p = dir * (1.0 + travel) + uAnti * age * age * 14.0 + across(axis, aSeed.wzyx) * sin(uTime * 0.7 + own * 6.0) * age * 0.8;
      vColor = vec3(1.0, 0.98, 0.94) * 1.6; // the jets: bright white
      size = 2.1;
      // a jet does not blow evenly: each source wakes and sleeps in its own rhythm, so the dust leaves in bursts. A particle shows only
      // if its source was awake when it left (its birth: now minus its age)
      float birth = uTime - age * life;
      float wake = (0.5 + 0.5 * sin(birth * 0.9 + k * 2.3)) * (0.5 + 0.5 * sin(birth * 0.37 + k * 5.1 + own * 0.6));
      burst = smoothstep(0.18, 0.45, wake);
    }
    vFade = (1.0 - age) * smoothstep(0.0, 0.08, age) * (0.6 + 0.4 * own) * burst;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(size * uScale / -mv.z, 1.0, 4.0);
    gl_Position = projectionMatrix * mv;
  }`;
function cometParticles() {
  const { dust, ion, jet } = HALLEY_PARTICLES;
  const n = dust + ion + jet;
  const seed = new Float32Array(n * 4);
  const kind = new Float32Array(n);
  const random = mulberry(1986);
  for (let i = 0; i < n; i++) {
    seed.set([random(), random(), random(), random()], i * 4);
    kind[i] = i < dust ? 0 : i < dust + ion ? 1 : 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); // unused, the shader makes the places
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  geometry.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uAnti: { value: new THREE.Vector3() }, uBack: { value: new THREE.Vector3() }, uSunward: { value: new THREE.Vector3() } },
      vertexShader: COMET_PARTICLE_VERTEX,
      fragmentShader: `
        varying vec3 vColor;
        varying float vFade;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(vColor * vFade * smoothstep(0.5, 0.0, d) * 0.9, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  points.frustumCulled = false;
  return points;
}
// the soft glow of the two tails as a volume: a long stretched sphere along x (away from the Sun): the dust tail broad, the gas tail thin
const TAIL_FRAGMENT = `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uWidth;   // the width at the far end, in the units of the sphere
  ${VOLUME_RAY_GLSL}
  ${NOISE_GLSL}
  void main() {
    vec3 ro, rd;
    float t0, t1;
    if (!volumeRay(ro, rd, t0, t1)) discard;
    const int STEPS = ${VOLUME_STEPS};
    float dt = (t1 - t0) / float(STEPS);
    float t = t0 + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 col = vec3(0.0);
    for (int i = 0; i < STEPS; i++) {
      vec3 p = ro + rd * t;
      float along = p.x * 0.5 + 0.5;                       // 0 at the head, 1 at the far end
      float w = mix(0.012, uWidth, sqrt(along)); // narrow at the head, wider further out
      float d = exp(-(p.y * p.y + p.z * p.z) / (w * w)) * smoothstep(0.0, 0.012, along) * (1.0 - along) * (1.0 - along);
      d *= 0.7 + 0.6 * noise(vec3(p.x * 6.0 - uTime * 0.25, p.y * 14.0, p.z * 14.0));
      col += uColor * d * dt * 4.0;
      t += dt;
    }
    gl_FragColor = vec4(1.0 - exp(-col * 1.5), 1.0);
  }`;
function tailGlow(anti, back, length, width, color, bend) {
  const holder = new THREE.Group();
  holder.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), anti.clone().addScaledVector(back, bend).normalize());
  const mesh = volumeMesh(TAIL_FRAGMENT, { uColor: { value: new THREE.Color(color) }, uWidth: { value: width } });
  mesh.scale.set(length / 2, length / 2, length / 2);
  mesh.position.x = length / 2;
  holder.add(mesh);
  return { holder, mesh };
}
// a value noise in 3D for shapes made once in JavaScript (the nucleus of a comet)
function shapeNoise(x, y, z, seed) {
  const h = (i, j, k) => {
    const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + seed * 19.3) * 43758.5453;
    return s - Math.floor(s);
  };
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - i), v = f(y - j), w = f(z - k);
  const lerp = (a, b, t) => a + (b - a) * t;
  return lerp(
    lerp(lerp(h(i, j, k), h(i + 1, j, k), u), lerp(h(i, j + 1, k), h(i + 1, j + 1, k), u), v),
    lerp(lerp(h(i, j, k + 1), h(i + 1, j, k + 1), u), lerp(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v),
    w
  );
}
// The surface of the nucleus, all in the shader (the mesh itself is smooth): a rubble of rounded boulders at three sizes, their cracks
// dark, each boulder a little brighter or darker; between them smooth fields of fine dust where few boulders lie. The small bumps tilt the
// normal, so the low Sun throws them into relief. Hard light: almost nothing on the night side, a faint glow from the coma.
const NUCLEUS_VERTEX = `
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  void main() {
    vLocal = position;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const NUCLEUS_FRAGMENT = `
  uniform vec3 uSunDir;   // towards the Sun, in the world
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  ${NOISE_GLSL}
  vec3 hash3(vec3 p) { return vec3(hash(p), hash(p + 17.13), hash(p + 31.71)); }
  // distance to the nearest of randomly placed points (cells), and a random number of that cell
  float cells(vec3 p, out float id) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    float best = 9.0;
    id = 0.0;
    for (int x = -1; x <= 1; x++)
    for (int y = -1; y <= 1; y++)
    for (int z = -1; z <= 1; z++) {
      vec3 g = vec3(float(x), float(y), float(z));
      vec3 r = g + hash3(i + g) * 0.8 + 0.1 - f;
      float d = dot(r, r);
      if (d < best) { best = d; id = hash(i + g + 5.3); }
    }
    return sqrt(best);
  }
  float smoothField(vec3 p) { return smoothstep(0.6, 0.72, noise(p * 3.4 + 2.0) * 0.7 + noise(p * 7.5) * 0.3); }
  // the height of the rubble at a point: rounded boulders at three sizes, fewer in the smooth fields
  float rubble(vec3 p, out float rockId) {
    float id1, id2, id3;
    float b1 = 1.0 - smoothstep(0.0, 0.5, cells(p * 11.0, id1));
    float b2 = 1.0 - smoothstep(0.0, 0.48, cells(p * 26.0 + 7.0, id2));
    float b3 = 1.0 - smoothstep(0.0, 0.45, cells(p * 60.0 + 3.0, id3));
    float m = smoothField(p);
    // a boulder is a rounded bump; most of the surface is small ones, a few big ones lie scattered
    float big = step(0.72, id1);
    rockId = id2;
    return (1.0 - 0.6 * m) * (0.7 * big * b1 * b1 + 0.35 * b2 * b2) + 0.14 * b3 + 0.025 * noise(p * 140.0);
  }
  void main() {
    vec3 p = vLocal;
    float id;
    float h0 = rubble(p, id);
    float e = 0.0035;
    float dummy;
    vec3 grad = vec3(rubble(p + vec3(e, 0.0, 0.0), dummy) - h0, rubble(p + vec3(0.0, e, 0.0), dummy) - h0, rubble(p + vec3(0.0, 0.0, e), dummy) - h0) / e;
    vec3 n = normalize(vNormalW - grad * 0.02);
    float diff = max(dot(n, normalize(uSunDir)), 0.0);
    float m = smoothField(p);
    // the colour: grey rock, each boulder a little different, the cracks between them dark; the dust of the smooth fields a little lighter
    float shade = 0.9 + 0.16 * noise(p * 18.0) + 0.12 * (id - 0.5);         // small soft changes of brightness, a touch per boulder
    vec3 rock = vec3(0.42, 0.41, 0.4) * shade * (0.6 + 0.4 * smoothstep(0.0, 0.2, h0)); // the cracks between the boulders darker
    vec3 dust = vec3(0.52, 0.51, 0.49) * (0.94 + 0.12 * noise(p * 40.0));
    vec3 col = mix(rock, dust, m * 0.6);
    vec3 lit = col * diff * 1.45 + col * 0.015 + vec3(0.55, 0.7, 0.85) * 0.008;
    gl_FragColor = vec4(lit, 1.0);
  }`;
// A sphere of many triangles whose corners are shared (an icosphere from three.js has its own corners for every triangle, so its
// normals come out flat and every triangle shows as a grey facet)
function smoothSphere(detail) {
  const flat = new THREE.IcosahedronGeometry(1, detail).attributes.position;
  const index = [];
  const points = [];
  const seen = new Map();
  for (let i = 0; i < flat.count; i++) {
    const key = `${flat.getX(i).toFixed(5)},${flat.getY(i).toFixed(5)},${flat.getZ(i).toFixed(5)}`;
    let k = seen.get(key);
    if (k === undefined) {
      k = points.length / 3;
      seen.set(key, k);
      points.push(flat.getX(i), flat.getY(i), flat.getZ(i));
    }
    index.push(k);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(points), 3));
  geometry.setIndex(index);
  return geometry;
}
// The shape of the nucleus: a long body and a rounder head at one end, joined by a neck that dips in from above, the underside fairly
// straight (after pictures of small bodies up close, like the asteroid Itokawa; an artist's picture, not the measured shape of Halley).
// Two ellipsoids melted together; each corner of the sphere is pushed out along its direction until it meets that surface.
function nucleusShape(p) {
  const ellipsoid = (x, y, z, r) => (Math.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2) - 1) * Math.min(r[0], r[1], r[2]);
  const smin = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };
  // the body: bent like a bean (its middle sags, its far end turns up and to one side), its top rounder than its flat underside
  const bx = p.x - 0.22;
  const by = p.y + 0.02 + 0.16 * bx * bx - 0.1 * Math.max(bx - 0.3, 0);
  const bz = p.z - 0.1 * bx;
  const body = ellipsoid(bx, by, bz, [0.8, by > 0 ? 0.4 : 0.3, bz > 0 ? 0.44 : 0.36]);
  // the head: smaller, set off to one side and up, and tilted against the body
  const ca = Math.cos(0.45), sa = Math.sin(0.45);
  const hx0 = p.x + 0.7, hy0 = p.y - 0.12, hz0 = p.z - 0.1;
  const hx = ca * hx0 + sa * hy0, hy = -sa * hx0 + ca * hy0;
  const head = ellipsoid(hx, hy, hz0, [0.4, 0.33, hy0 > 0 ? 0.36 : 0.31]);
  // a hump on the back near the far end
  const hump = ellipsoid(p.x - 0.62, p.y - 0.12, p.z + 0.08, [0.3, 0.24, 0.28]);
  let d = smin(smin(body, head, 0.14), hump, 0.2);
  // the neck cuts in deep from one side only (above and in front), hardly from below
  d += 0.32 * Math.exp(-(((p.x + 0.28) / 0.17) ** 2)) * Math.max(p.y + 0.6 * p.z, 0);
  // two almost flat faces, as if broken off
  const smax = (a, b, k) => -smin(-a, -b, k); // a soft edge where a face is cut off
  d = smax(d, 0.6 * (p.x * 0.35 + p.z * 0.94 - 0.36), 0.08);
  d = smax(d, 0.6 * (-p.x * 0.5 - p.y * 0.2 - p.z * 0.84 - 0.33), 0.08);
  return d;
}
function cometNucleus() {
  const geometry = smoothSphere(IS_MOBILE ? 5 : 6);
  const pos = geometry.attributes.position;
  const v = new THREE.Vector3();
  const q = new THREE.Vector3();
  const random = mulberry(1910);
  const dents = Array.from({ length: 7 }, () => [new THREE.Vector3((random() - 0.5) * 2.2, (random() - 0.5) * 0.7, (random() - 0.5) * 0.8), 0.12 + random() * 0.14, 0.02 + random() * 0.03]);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    // from the middle outwards along v, find where the surface is (halving the step)
    let lo = 0.02, hi = 1.4;
    for (let k = 0; k < 24; k++) {
      const mid = (lo + hi) / 2;
      if (nucleusShape(q.copy(v).multiplyScalar(mid)) < 0) lo = mid;
      else hi = mid;
    }
    q.copy(v).multiplyScalar(lo);
    // gentle lumps and a few shallow dents, so it is not a smooth egg
    let r = 1 + 0.09 * (shapeNoise(q.x * 1.7 + 3, q.y * 1.7, q.z * 1.7, 1) - 0.5) + 0.025 * (shapeNoise(q.x * 5, q.y * 5, q.z * 5, 2) - 0.5);
    for (const [c, size, depth] of dents) r -= (depth / lo) * (1 - smoothCpu(size * 0.4, size, q.distanceTo(c)));
    q.multiplyScalar(r);
    pos.setXYZ(i, q.x, q.y, q.z);
  }
  geometry.computeVertexNormals();
  return new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({ uniforms: { uSunDir: { value: new THREE.Vector3(1, 0, 0) } }, vertexShader: NUCLEUS_VERTEX, fragmentShader: NUCLEUS_FRAGMENT })
  );
}
function giottoModel() {
  // Giotto: a drum covered with solar cells, gold blankets on its ends, a silver band at the rims, the dish on its mast
  // on top (tilted, it looked back to the Earth) with its feed, and at the front the double dust shield: a thin aluminium sheet before a
  // thicker one, to stop the dust of the comet (drawn after the usual look of such shields)
  const probe = new THREE.Group();
  const { cells, white, alu, dark, foil } = probeMaterials();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.6, 48, 1, true), cells);
  const rim = (y) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.012, 8, 48), alu);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    return ring;
  };
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), foil);
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.3;
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 24), alu); // the turning platform under the dish
  platform.position.y = 0.36;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 12), alu);
  mast.position.y = 0.55;
  const dishProfile = [];
  for (let i = 0; i <= 12; i++) {
    const x = (i / 12) * 0.46;
    dishProfile.push(new THREE.Vector2(x, 0.35 * x * x));
  }
  const dish = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(dishProfile, 48), white);
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.08, 12), alu);
  feed.position.y = 0.2;
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const from = new THREE.Vector3(Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4);
    const to = new THREE.Vector3(0, 0.18, 0);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, from.distanceTo(to), 4), alu);
    strut.position.copy(from).add(to).multiplyScalar(0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    dish.add(strut);
  }
  dish.add(bowl, feed);
  dish.position.y = 0.7;
  dish.rotation.x = 0.75; // tilted back towards the Earth
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), foil);
  bottom.rotation.x = Math.PI / 2;
  bottom.position.y = -0.3;
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 48), dark);
  shield.position.y = -0.36; // the thicker rear sheet of the dust shield
  const bumper = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.012, 48), alu);
  bumper.position.y = -0.5; // the thin aluminium sheet in front of it
  const posts = new THREE.Group();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 4), alu);
    post.position.set(Math.cos(a) * 0.5, -0.43, Math.sin(a) * 0.5);
    posts.add(post);
  }
  probe.add(body, rim(0.3), rim(-0.3), top, platform, mast, dish, bottom, shield, bumper, posts);
  return probe;
}
// "A journey of a lifetime", on a button: Halley's whole orbit seen from above, with the orbits of the four giant planets (circles at their
// mean distances). The comet moves along the orbit of the JPL elements (Kepler: fast at the Sun, slow far out), the years run from the
// perihelion of 9 February 1986 to the return in 2061 (aphelion in late 2023, half way). The time is slowed near the Sun so the swing can be
// seen; the tail points away from the Sun and grows near it, its length drawn freely.
const HALLEY_TEXT = {
  en: { play: "▶ The journey of 76 years", stop: "■ Stop", sun: "Sun", today: "today", far: "farthest 2023", note: "Orbit after JPL data, seen from above. Time slowed near the Sun; tail drawn freely.", names: ["Jupiter", "Saturn", "Uranus", "Neptune"], au: (r) => `${r} times as far from the Sun as the Earth` },
  de: { play: "▶ Die Reise von 76 Jahren", stop: "■ Stopp", sun: "Sonne", today: "heute", far: "am fernsten 2023", note: "Bahn nach JPL-Daten, von oben gesehen. Zeit in Sonnennähe gebremst; Schweif frei gezeichnet.", names: ["Jupiter", "Saturn", "Uranus", "Neptun"], au: (r) => `${r}-mal so weit von der Sonne wie die Erde` },
  ja: { play: "▶ 76年の旅", stop: "■ 停止", sun: "太陽", today: "現在", far: "最も遠い 2023", note: "JPLのデータによる軌道を上から見た図。太陽の近くでは時間を遅くしています。尾は想像です。", names: ["木星", "土星", "天王星", "海王星"], au: (r) => `太陽からの距離は地球の${r}倍` },
  bg: { play: "▶ Пътуването от 76 години", stop: "■ Стоп", sun: "Слънце", today: "днес", far: "най-далеч 2023", note: "Орбита по данни на JPL, гледана отгоре. Край Слънцето времето е забавено; опашката е нарисувана свободно.", names: ["Юпитер", "Сатурн", "Уран", "Нептун"], au: (r) => `${r} пъти по-далеч от Слънцето от Земята` },
};
function halleyJourney() {
  const words = HALLEY_TEXT[lang] ?? HALLEY_TEXT.en;
  const el = ORBITS.bodies[0].el;
  const period = (2 * Math.PI) / (el.n !== undefined ? el.n * DEG : GAUSS_K / Math.sqrt(el.a ** 3));
  const flat = (k) => bodyPosition(el, el.tp + k * period);
  const far = flat(0.5);
  const turn = -Math.atan2(far.y, far.x); // the long axis lies flat, the far end to the right
  const place = (p) => [p.x * Math.cos(turn) - p.y * Math.sin(turn), p.x * Math.sin(turn) + p.y * Math.cos(turn)];
  const path = Array.from({ length: 721 }, (_, i) => place(flat(i / 720)));
  const card = document.createElement("div");
  card.id = "exhibit-card";
  const canvas = document.createElement("canvas");
  const note = document.createElement("p");
  note.textContent = words.note;
  card.append(canvas, note);
  document.body.append(card);
  const width = Math.min(window.innerWidth - 20, 620, (window.innerHeight - 300) * 1.04);
  const size = Math.max(260, width);
  const ratio = Math.min(window.devicePixelRatio, 2);
  canvas.width = canvas.height = size * ratio;
  canvas.style.width = canvas.style.height = `${size}px`;
  const g = canvas.getContext("2d");
  const unit = size / 69; // astronomical units to pixels
  const px = ([x, y]) => [size * 0.5 + (x - 2.5) * unit, size * 0.5 - y * unit];
  const random = mulberry(76);
  const stars = Array.from({ length: 140 }, () => [random() * size, random() * size, random()]);
  const dust = Array.from({ length: 90 }, () => [random(), random() - 0.5, random()]);
  const text = (t, x, y, colour, px0 = 12, bold = false) => {
    g.font = `${bold ? 700 : 500} ${px0}px system-ui, sans-serif`;
    g.fillStyle = colour;
    g.textAlign = "center";
    g.fillText(t, x, y);
  };
  const dot = ([x, y], r, colour) => {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  const glow = ([x, y], r, colour) => {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, colour);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    dot([x, y], r, grad);
  };
  let k = 0.94; // starts on the way in: soon the swing round the Sun
  let last = performance.now();
  return (now) => {
    const here = place(flat(k));
    const r = Math.hypot(...here);
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    k = REDUCED_MOTION ? 0.54 : (k + (seconds / 16) * THREE.MathUtils.clamp(r / 16, 0.07, 1.4)) % 1;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, size, size);
    for (const [x, y, b] of stars) dot([x, y], 0.4 + b * 0.8, `rgba(255,255,255,${0.15 + 0.5 * b * (0.75 + 0.25 * Math.sin(now / 600 + x))})`);
    const sun = px([0, 0]);
    for (const [i, au] of [5.2, 9.6, 19.2, 30.1].entries()) {
      g.strokeStyle = ["rgba(230,190,140,0.55)", "rgba(240,220,150,0.5)", "rgba(150,220,230,0.45)", "rgba(110,150,255,0.5)"][i];
      g.lineWidth = 1;
      g.beginPath();
      g.arc(...sun, au * unit, 0, Math.PI * 2);
      g.stroke();
      if (i !== 0) text(words.names[i], sun[0], i === 3 ? sun[1] + au * unit - 5 : sun[1] - au * unit - 4, g.strokeStyle, 11); // Neptune below, clear of the year
    }
    // the whole orbit faintly, the part already travelled bright
    for (const [to, style, line] of [[720, "rgba(255,255,255,0.22)", 1], [Math.floor(k * 720), "rgba(120,210,255,0.9)", 2]]) {
      g.strokeStyle = style;
      g.lineWidth = line;
      g.beginPath();
      path.slice(0, to + 1).forEach((p, i) => (i ? g.lineTo(...px(p)) : g.moveTo(...px(p))));
      g.stroke();
    }
    glow(sun, 22, "rgba(255,200,80,0.9)");
    dot(sun, 4, "#fff3c4");
    text(words.sun, sun[0], sun[1] + 24, "#ffe39a", 11);
    dot(px(path[360]), 2.5, "#aab4c8");
    text(words.far, px(path[360])[0] - 38, px(path[360])[1] - 26, "#aab4c8", 11);
    const today = px(place(flat((2026.93 - 1986.11) / 75.45)));
    dot(today, 3.5, "#7dffb0");
    text(words.today, today[0], today[1] + 18, "#7dffb0", 12, true);
    // the comet: its tails away from the Sun, longer and brighter near it
    const at = px(here);
    const away = [at[0] - sun[0], at[1] - sun[1]];
    const length = Math.hypot(...away) || 1;
    const dir = [away[0] / length, away[1] / length];
    const strength = THREE.MathUtils.clamp(3.5 / (r + 0.8), 0.06, 1);
    const tail = 16 + 120 * strength;
    g.globalCompositeOperation = "lighter";
    for (const [colour, bend] of [["120,170,255", 0], ["255,205,130", 0.22]]) {
      const end = [at[0] + (dir[0] - dir[1] * bend) * tail, at[1] + (dir[1] + dir[0] * bend) * tail];
      const grad = g.createLinearGradient(...at, ...end);
      grad.addColorStop(0, `rgba(${colour},${0.35 + 0.55 * strength})`);
      grad.addColorStop(1, `rgba(${colour},0)`);
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(...at);
      g.lineTo(end[0] - dir[1] * tail * 0.13, end[1] + dir[0] * tail * 0.13);
      g.lineTo(end[0] + dir[1] * tail * 0.13, end[1] - dir[0] * tail * 0.13);
      g.fill();
    }
    for (const [d, side, speed] of dust) {
      const u = (d + (REDUCED_MOTION ? 0 : (now / 1400) * (0.4 + speed))) % 1;
      dot([at[0] + dir[0] * u * tail - dir[1] * side * u * tail * 0.3, at[1] + dir[1] * u * tail + dir[0] * side * u * tail * 0.3], 1, `rgba(255,235,200,${(1 - u) * strength})`);
    }
    glow(at, 8 + 12 * strength, "rgba(200,235,255,0.95)");
    g.globalCompositeOperation = "source-over";
    dot(at, 2.5, "#ffffff");
    const year = Math.floor(1986.11 + k * 75.45);
    text(String(year), size / 2, 34, "#ffffff", 30, true);
    text(words.au(r < 2 ? r.toFixed(1).replace(".", lang === "de" || lang === "bg" ? "," : ".") : Math.round(r)), size / 2, 54, "#9fd4ff", 12);
  };
}
EXHIBITS.halley = {
  note: "halleyNote",
  hideSolar: true, // near the Sun the orbits and names of the map would cross the picture
  label: () => ({ de: "Halleyscher Komet", ja: "ハレー彗星", bg: "Халеевата комета" })[lang] ?? "Halley's Comet",
  place() {
    const el = ORBITS.bodies[0].el; // 1P/Halley
    solar.group.updateMatrixWorld();
    const at = (jd) => solar.group.localToWorld(mapEcliptic(bodyPosition(el, jd), new THREE.Vector3()));
    const comet = at(HALLEY_JD);
    const back = at(HALLEY_JD - 5).sub(comet).normalize(); // where it came from: the dust tail bends that way
    const sun = solar.group.getWorldPosition(new THREE.Vector3());
    const anti = comet.clone().sub(sun).normalize();
    const side = anti.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const S = 0.006; // map units per unit of the model (half the length of the nucleus)
    // from the side: the jets towards the Sun and both tails away from it run across the picture, the nucleus half lit
    const eye = comet.clone().addScaledVector(side, 12 * S).addScaledVector(anti, -2 * S).add(new THREE.Vector3(0, 2.5 * S, 0));
    // the camera looks a little past the nucleus along the tails; on an upright (narrow) screen less, or the nucleus falls out of the picture
    const point = comet.clone().addScaledVector(anti, (window.innerWidth < window.innerHeight ? 2 : 6) * S);
    this.at = { comet, back, sun, anti, side, S };
    return { point, eye };
  },
  build(point, eye) {
    const { comet, back, sun, anti, side, S } = this.at;
    const group = new THREE.Group();
    group.position.copy(comet);
    group.scale.setScalar(S);
    const nucleus = cometNucleus();
    nucleus.rotation.set(0.4, 0, 0);
    // its long axis across the view (along the tails), so both lumps show; it turns round that axis
    const nucleusHolder = new THREE.Group();
    nucleusHolder.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), anti.clone().addScaledVector(side, -anti.dot(side)).normalize());
    nucleusHolder.add(nucleus);
    nucleus.material.uniforms.uSunDir.value.copy(anti).negate(); // its own light: towards the Sun
    const coma = volumeMesh(COMA_FRAGMENT, { uAnti: { value: anti.clone() } });
    coma.scale.setScalar(18);
    const particles = cometParticles();
    const u = particles.material.uniforms;
    u.uAnti.value.copy(anti);
    u.uBack.value.copy(back.clone().addScaledVector(anti, -back.dot(anti)).normalize());
    u.uSunward.value.copy(anti).negate();
    u.uScale.value = eye.distanceTo(comet); // a point of about two pixels near the nucleus
    const giotto = giottoModel();
    const light = new THREE.DirectionalLight(0xfff6e8, 4.5);
    // the light hangs in the group, which is scaled: its place is given in the group's own units, in the direction of the Sun
    light.position.copy(sun).sub(comet).divideScalar(S);
    light.target = nucleus;
    const dustTail = tailGlow(anti, u.uBack.value, 170, 0.075, 0xffc060, 0.3);
    const gasTail = tailGlow(anti, u.uBack.value, 220, 0.03, 0x5a9cff, -0.12); // a little to the other side of the dust tail
    group.add(nucleusHolder, coma, dustTail.holder, gasTail.holder, particles, giotto, light);
    const giottoLabel = labelSprite("Giotto");
    giottoLabel.center.set(0.5, -1.4);
    giottoLabel.visible = false;
    // the names of the three kinds of particles, shown as a small legend in a corner (floating names covered the picture)
    const kinds = ({
      de: ["Jets aus Gas und Staub", "Staubschweif", "Gasschweif"],
      ja: ["ガスとちりのジェット", "ちりの尾", "ガスの尾"],
      bg: ["Струи от газ и прах", "Прашна опашка", "Газова опашка"],
    })[lang] ?? ["Jets of gas and dust", "Dust tail", "Gas tail"];
    // the group is not turned, so directions of the map are directions of the model too
    const up = side.clone().cross(anti).normalize();
    const words = HALLEY_TEXT[lang] ?? HALLEY_TEXT.en;
    const button = {
      text: words.play,
      press: (event) => {
        const open = document.getElementById("exhibit-card");
        if (open && !open.classList.contains("gone")) {
          open.classList.add("gone"); // fades out, then leaves
          setTimeout(() => open.remove(), 900);
          group.userData.journey = null;
        } else {
          open?.remove();
          group.userData.journey = halleyJourney();
        }
        event.currentTarget.textContent = group.userData.journey ? words.stop : words.play;
      },
    };
    group.userData = { button, journey: null, nucleus, coma, tails: [dustTail.mesh, gasTail.mesh], particles, giotto, giottoLabel, anti, side, up, extraMarks: [giottoLabel], legend: [["#ffffff", kinds[0]], ["#ffc060", kinds[1]], ["#5a9cff", kinds[2]]] };
    return group;
  },
  // the jets and tails stream, the nucleus turns slowly; every 30 s Giotto crosses, from the Sun's side past the nucleus
  step(model, t, now) {
    const { nucleus, coma, tails, particles, giotto, giottoLabel } = model.userData;
    model.userData.journey?.(performance.now());
    particles.material.uniforms.uTime.value = now;
    coma.material.uniforms.uTime.value = now;
    setEye(coma);
    for (const tail of tails) {
      tail.material.uniforms.uTime.value = now;
      setEye(tail);
    }
    nucleus.rotation.x = 0.4 + (REDUCED_MOTION ? 0 : now * 0.05); // round its long axis: both lumps stay in view
    const f = REDUCED_MOTION ? 99 : (t + 22) % 30;
    const pass = f < 8 ? f / 8 : -1;
    giotto.visible = pass >= 0;
    giottoLabel.visible = pass >= 0;
    if (pass >= 0) {
      // from the Sun's side, a little below, across in front of the nucleus, 3 units from it (really 596 km)
      const { anti, side, up } = model.userData;
      giotto.position.set(0, 0, 0).addScaledVector(side, 3).addScaledVector(anti, -9 + 18 * pass).addScaledVector(up, -2 + 4 * pass);
      giotto.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), anti); // the dust shield to the front, the way it flies
      giottoLabel.position.copy(model.localToWorld(giotto.position.clone()));
    }
  },
};

// ---------------------------------------------------------------- round three of the discoveries: Enceladus, Io, Shoemaker-Levy 9, the
// Ring Nebula, Pluto's heart. Shared parts first.

// Jets and fountains of particles from points on a moon (its own space: radius 1). Every particle has its source (aSource, a point on the
// surface, which is also the way "up" there), a random direction in a cone round "up" (aSeed), its own speed and life; it flies out and
// gravity pulls it back towards the middle (uGravity; 0 for the weak pull of a small moon: the jets run straight out). An umbrella shape
// comes from a strong pull. Their light is added; uForward makes them brighter when the Sun is behind them (dust and ice scatter forwards).
const PLUME_VERTEX = `
  attribute vec3 aSource;
  attribute vec4 aSeed;
  uniform float uTime;
  uniform float uScale;
  uniform float uSpeed;
  uniform float uGravity;
  uniform float uLife;
  uniform float uCone;
  uniform float uSize;
  uniform float uMax;
  uniform float uPulse;   // 1: every source breathes in its own rhythm, in puffs
  varying float vFade;
  float rnd(float s) { return fract(sin(s * 91.345 + 3.7) * 43758.5453); }
  void main() {
    vec3 up = normalize(aSource);
    vec3 x = normalize(cross(up, abs(up.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
    vec3 y = cross(up, x);
    float ang = aSeed.x * 6.2831853;
    vec3 dir = normalize(up + (x * cos(ang) + y * sin(ang)) * sqrt(aSeed.y) * uCone);
    float own = rnd(aSeed.z * 7.0 + aSeed.w);
    float life = uLife * (0.6 + 0.8 * own);
    float t = fract(uTime / life + aSeed.w) * life;
    float speed = uSpeed * (0.5 + 0.9 * rnd(aSeed.y * 13.0 + aSeed.z));
    float h = fract(sin(dot(aSource, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float puff = 0.12 + 1.6 * pow(0.5 + 0.5 * sin((uTime - t) * (0.5 + 1.3 * h) + h * 40.0), 3.0) + 0.35 * sin((uTime - t) * (2.7 + 3.0 * h));
    speed *= mix(1.0, 0.75 + 0.3 * puff, uPulse);
    vec3 p = aSource + dir * speed * t - up * 0.5 * uGravity * t * t;
    vFade = smoothstep(0.0, 0.06, t / life) * (1.0 - t / life) * (0.5 + 0.5 * own) * mix(1.0, max(puff, 0.0), uPulse);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(uSize * uScale / -mv.z, 1.0, uMax);
    gl_Position = projectionMatrix * mv;
  }`;
// smooth noise for shapes built on the processor (the same idea as in the shaders), 0 to 1
function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = (v) => v * v * (3 - 2 * v);
  const u = s(x - i), v = s(y - j), w = s(z - k);
  const h = (a, b, c) => {
    const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const mix = THREE.MathUtils.lerp;
  return mix(mix(mix(h(i, j, k), h(i + 1, j, k), u), mix(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), mix(mix(h(i, j, k + 1), h(i + 1, j, k + 1), u), mix(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w);
}
const rough = (p, f) => 0.55 * noise3(p.x * f, p.y * f, p.z * f) + 0.3 * noise3(p.x * f * 2.1, p.y * f * 2.1, p.z * f * 2.1) + 0.15 * noise3(p.x * f * 4.3, p.y * f * 4.3, p.z * f * 4.3) - 0.5;
// a ball whose surface has a real shape: radius(direction) gives the distance from the middle
function shapedSphere(radius, segments = IS_MOBILE ? 256 : 448) {
  const geometry = new THREE.SphereGeometry(1, segments, Math.round(segments * 0.7));
  const position = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize();
    v.multiplyScalar(radius(v));
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  // no line along the seam: both edges of the map get the same slope
  const normal = geometry.attributes.normal;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let row = 0; row < position.count; row += segments + 1) {
    a.fromBufferAttribute(normal, row).add(b.fromBufferAttribute(normal, row + segments)).normalize();
    normal.setXYZ(row, a.x, a.y, a.z);
    normal.setXYZ(row + segments, a.x, a.y, a.z);
  }
  return geometry;
}
// round hollows with a raised rim: [direction, angular radius, depth, rim]
function hollows(p, list) {
  let h = 0;
  for (const [c, size, depth, rim] of list) {
    const d = p.distanceTo(c) / size;
    if (d > 2) continue;
    h += d < 1 ? -depth * (1 - d ** 4) + rim * d ** 6 : rim * Math.exp(-((d - 1) ** 2) * 9);
  }
  return h;
}
// switch the button of the picture on or off by itself, as the story asks
function setToggle(model, on) {
  const data = model.userData;
  const running = data.on !== null && data.off === null;
  if (running !== on) document.getElementById("exhibit-button")?.click();
}
// stages of a story that are the same picture doing something else
const STAGE_VIEWS = { gwligo: "gw", saturnringsall: "saturnrings", ringnebcore: "ringneb", iolake: "io", enceladusocean: "enceladus", redspotdeep: "redspot", pds70c: "pds70", plutoice: "pluto", plutoair: "pluto", ringnebside: "ringneb", enceladusfly: "enceladus", olympusfoot: "olympus", olympuslava: "olympus", betelgeuseboom: "betelgeuse", m87ring: "m87", m87hole: "m87", oumuamuaclose: "oumuamua", dartwhere: "dart", titanland: "titan", titanrivers: "titan", trappistsizes: "trappist" };
// a ragged puff of cloud, a few different ones: for explosions and smoke that mix where they overlap
let puffMaps;
function puffTexture(i) {
  puffMaps ??= [1, 2, 3, 4].map((seed) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const g = canvas.getContext("2d");
    const image = g.createImageData(128, 128);
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const u = (x - 64) / 64, v = (y - 64) / 64;
        const p = { x: u * 2 + seed * 7, y: v * 2, z: seed };
        const d = Math.hypot(u, v) + rough(p, 1.6) * 0.75;
        const a = Math.max(0, Math.min(1, (0.92 - d) * 1.7)) * Math.max(0, 1 - Math.hypot(u, v) ** 4);
        const light = Math.max(0, Math.min(1, 0.72 + rough(p, 3.1) * 0.9 - v * 0.2));
        image.data.set([light * 255, light * 255, light * 255, a * 255], (y * 128 + x) * 4);
      }
    g.putImageData(image, 0, 0);
    return new THREE.CanvasTexture(canvas);
  });
  return puffMaps[i % puffMaps.length];
}
function puffSprite(i, additive) {
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTexture(i), transparent: true, opacity: 0, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
}
// a soft round glow drawn at its real depth (in front of a planet or behind it), its size in the units of its parent
function glowSprite(color, size, opacity = 1) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  sprite.scale.setScalar(size);
  return sprite;
}
function plumes(sources, count, { speed, gravity = 0, life, cone, size = 2, max = 4, color, forward = 0, pulse = 0 }) {
  const random = mulberry(count + sources.length * 31);
  const source = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const s = sources[Math.floor(random() * sources.length)];
    const p = typeof s === "function" ? s(random) : s;
    source.set([p.x, p.y, p.z], i * 3);
    seed.set([random(), random(), random(), random()], i * 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aSource", new THREE.BufferAttribute(source, 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: 1 },
        uSpeed: { value: speed },
        uGravity: { value: gravity },
        uLife: { value: life },
        uCone: { value: cone },
        uSize: { value: size },
        uMax: { value: max },
        uPulse: { value: pulse },
        uColor: { value: new THREE.Color(color) },
        uBright: { value: 1 },
      },
      vertexShader: PLUME_VERTEX,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uBright;
        varying float vFade;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(uColor * vFade * uBright * smoothstep(0.5, 0.0, d), 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  points.frustumCulled = false;
  points.userData.forward = forward;
  return points;
}
// a moon with its own map or colour, lit by the Sun, with a relief from noise; uHot: glowing spots (direction xyz, strength w) that shine
// also on the night side (lava)
const MOON_SURFACE_FRAGMENT = `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform vec3 uTint;
  uniform vec3 uSun;
  uniform vec4 uHot[6];
  uniform vec3 uFillDir;   // a soft second light (the shine of the planet nearby) from this direction, of this colour
  uniform vec3 uFill;
  uniform float uSat;      // more (above 1) or less colour than the map
  uniform vec2 uTone;      // the contrast (a power) and the gain of the map
  uniform float uRelief;   // how much the made-up small relief tilts the light (0: none, where the map has its own shading)
  uniform float uIce;      // 1: an icy moon (bright, a bluish sheen, tiger stripes at the south pole)
  uniform float uIo;       // 1: Io, with volcanic craters (paterae), mountains and a lake of lava at uLake
  uniform vec3 uLake;
  uniform vec4 uPit[40];   // craters: direction and angular radius
  uniform vec3 uRing, uFlow, uFlowEnd, uSlit, uSlitDir;
  uniform float uTime;
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  ${NOISE_GLSL}
  vec3 spot3(vec3 g) { return fract(sin(vec3(dot(g, vec3(127.1, 311.7, 74.7)), dot(g, vec3(269.5, 183.3, 246.1)), dot(g, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }
  // the nearest of the points scattered over the globe: the way from it to p, and its own random numbers
  void nearest(vec3 p, out vec3 away, out vec3 own) {
    vec3 cell = floor(p), f = fract(p);
    float best = 9.0;
    for (int x = -1; x <= 1; x++)
      for (int y = -1; y <= 1; y++)
        for (int z = -1; z <= 1; z++) {
          vec3 g = vec3(float(x), float(y), float(z));
          vec3 r = f - g - spot3(cell + g);
          float d = dot(r, r);
          if (d < best) { best = d; away = r; own = spot3(cell + g + 19.0); }
        }
  }
  void main() {
    vec3 s = normalize(vLocal);
    vec2 uv = vec2(atan(s.z, -s.x) / 6.2831853 + 0.5, asin(clamp(s.y, -1.0, 1.0)) / 3.14159265 + 0.5);
    // the map read with its own slopes, so the seam where u jumps from 1 to 0 shows no line
    vec2 gx = dFdx(uv), gy = dFdy(uv);
    gx.x -= floor(gx.x + 0.5);
    gy.x -= floor(gy.x + 0.5);
    vec3 col = uHasMap > 0.5 ? textureGrad(uMap, uv, gx, gy).rgb : uTint;
    col *= mix(vec3(1.0), uTint, uHasMap);
    col = max(mix(vec3(dot(col, vec3(0.3, 0.55, 0.15))), col, uSat), 0.0);
    col = pow(col, vec3(uTone.x)) * uTone.y;
    // relief: small bumps tilt the light
    float e = 0.01;
    float h0 = fbm(s * 9.0);
    vec3 g = vec3(fbm(s * 9.0 + vec3(e, 0.0, 0.0)) - h0, fbm(s * 9.0 + vec3(0.0, e, 0.0)) - h0, fbm(s * 9.0 + vec3(0.0, 0.0, e)) - h0) / e;
    vec3 n = normalize(normalize(vNormalW) - (g - s * dot(g, s)) * uRelief);
    if (uIce > 0.5 && uHasMap > 0.5) {
      col = clamp(col * vec3(1.55, 1.6, 1.68), 0.0, 1.0); // the real map, as bright as fresh ice
    } else if (uIce > 0.5) {
      // the ice: craters soft in the north, a smooth south; four long, parallel cracks round the south pole, darker and bluish
      col = mix(vec3(0.86, 0.9, 0.95), vec3(0.97, 0.98, 1.0), noise(s * 14.0));
      float south = smoothstep(-0.45, -0.7, s.y);
      float across = s.x * 0.8 + s.z * 0.6;
      float stripe = 1.0 - smoothstep(0.0, 0.035, abs(fract(across * 4.2 + 0.12 * (noise(s * 6.0) - 0.5)) - 0.5) - 0.015);
      stripe *= 1.0 - smoothstep(0.38, 0.44, abs(across));
      col = mix(col, vec3(0.42, 0.62, 0.72), stripe * south * 0.85);
    }
    float gloss = 0.0;
    vec3 fire = vec3(0.0);
    if (uIo > 0.5) {
      // fine grain of the ground, for the view from close by
      col *= 0.86 + 0.28 * fbm(s * 70.0);
      vec3 warp = vec3(noise(s * 23.0), noise(s * 23.0 + 7.0), noise(s * 23.0 + 13.0)) - 0.5;
      // the colours as in the Galileo pictures: violet grey plains, yellow sulphur, white frost, dark ragged flows (placed freely)
      vec3 sq = s + warp * 0.09;
      col = mix(col, vec3(0.62, 0.55, 0.6), smoothstep(0.46, 0.6, fbm(sq * 3.2)) * 0.62 * (1.0 - smoothstep(0.35, 0.75, abs(s.y))));
      col = mix(col, vec3(0.8, 0.68, 0.26), smoothstep(0.52, 0.66, fbm(sq * 5.0 + 11.0)) * 0.55);
      col = mix(col, vec3(0.9, 0.89, 0.84), smoothstep(0.57, 0.68, fbm(sq * 8.0 + 31.0)) * 0.65);
      col = mix(col, vec3(0.2, 0.13, 0.08), smoothstep(0.6, 0.66, fbm(sq * 10.0 + warp * 1.5 + 57.0)) * 0.85);
      vec3 away, own;
      nearest(sq * 11.0, away, own);
      if (own.x < 0.4) {
        // small dark volcanic spots, many with a pale or reddish collar
        float rr = length(away) / (0.08 + 0.2 * own.y * own.y);
        vec3 collar = own.z < 0.7 ? vec3(0.93, 0.9, 0.74) : vec3(0.7, 0.26, 0.08);
        col = mix(col, collar, smoothstep(0.9, 1.15, rr) * (1.0 - smoothstep(1.3, 2.6, rr)) * 0.65);
        col = mix(col, vec3(0.1, 0.065, 0.04), 1.0 - smoothstep(0.75, 1.05, rr));
      }
      // volcanic craters (paterae): the same list that shapes the ground. Dark floors, a narrow collar of fresh sulphur
      for (int i = 0; i < 40; i++) {
        float d = distance(s + warp * uPit[i].w * 0.6, uPit[i].xyz) / uPit[i].w;
        if (d > 2.4) continue;
        float kind = fract(float(i) * 0.618);
        vec3 deposit = kind < 0.45 ? vec3(0.9, 0.82, 0.45) : kind < 0.8 ? vec3(0.88, 0.87, 0.78) : vec3(0.62, 0.2, 0.05);
        col = mix(col, deposit, smoothstep(0.92, 1.1, d) * (1.0 - smoothstep(1.2, 2.3, d)) * 0.55 * noise(s * 55.0));
        vec3 bed = mix(vec3(0.035, 0.024, 0.018), vec3(0.3, 0.15, 0.045), smoothstep(0.42, 0.7, fbm(s * 45.0)));
        float inside = 1.0 - smoothstep(0.84, 0.95, d);
        col = mix(col, bed, inside);
        col = mix(col, col * 0.55, smoothstep(0.84, 0.9, d) * (1.0 - smoothstep(0.96, 1.04, d)));
      }
      // the great red ring round the biggest plume (after Pele)
      float ring = distance(s, uRing) + (fbm(s * 11.0) - 0.5) * 0.09;
      col = mix(col, vec3(0.66, 0.17, 0.045), exp(-pow((ring - 0.33) / 0.045, 2.0)) * 0.85 * (0.55 + 0.45 * noise(s * 40.0)));
      // a field of dark, young lava flows (after Prometheus), glowing in cracks and at the front; the vent is at uFlow, it runs to uFlowEnd
      vec3 along = uFlowEnd - uFlow;
      vec3 sw = s + warp * 0.07 + (vec3(noise(s * 9.0), noise(s * 9.0 + 5.0), noise(s * 9.0 + 9.0)) - 0.5) * 0.08;
      float k = clamp(dot(sw - uFlow, along) / dot(along, along), 0.0, 1.0);
      float off = distance(sw, uFlow + along * k) / (0.018 + 0.045 * k);
      float lava = 1.0 - smoothstep(0.75, 1.05, off);
      col = mix(col, vec3(0.05, 0.03, 0.022) * (0.6 + 1.2 * noise(s * 80.0)), lava);
      float vein = 1.0 - smoothstep(0.0, 0.05, abs(noise(sw * 48.0 + vec3(0.0, uTime * 0.05, 0.0)) - 0.5));
      fire += vec3(1.0, 0.34, 0.04) * lava * vein * (0.25 + 1.5 * k * k) + vec3(1.0, 0.45, 0.08) * exp(-pow((off - 0.85) / 0.12, 2.0)) * smoothstep(0.75, 1.0, k) * 1.2;
      // the fissure that throws fire fountains (after Tvashtar): a glowing slit
      vec3 slit = s + warp * 0.012 - uSlit;
      float len = dot(slit, uSlitDir);
      float wide = length(slit - uSlitDir * clamp(len, -0.07, 0.07));
      fire += vec3(1.0, 0.4, 0.06) * exp(-pow(wide / 0.007, 2.0)) * (1.2 + noise(s * 130.0 + uTime)) + vec3(0.8, 0.18, 0.02) * exp(-pow(wide / 0.03, 2.0)) * 0.35;
      // the lake of lava (after Loki Patera): a black skin smooth as glass, islands in it, glowing lava along the shores (NASA, Juno)
      vec3 q = s - uLake + warp * 0.03;
      float far = length(q);
      if (far < 0.24) {
        float shore = far / (0.115 + 0.018 * noise(s * 30.0));
        float isle = (length(q + vec3(noise(s * 60.0) - 0.5) * 0.03) / 0.05);
        float lake = (1.0 - smoothstep(0.97, 1.0, shore)) * smoothstep(0.92, 1.05, isle);
        col = mix(col, vec3(0.9, 0.78, 0.4), smoothstep(1.0, 1.08, shore) * (1.0 - smoothstep(1.15, 1.9, shore)) * 0.6);
        col = mix(col, vec3(0.022, 0.018, 0.016), lake);
        n = normalize(mix(n, normalize(vNormalW), lake));
        gloss = lake;
        float flicker = 0.55 + 0.9 * noise(s * 90.0 + vec3(uTime * 0.5, 0.0, uTime * 0.35));
        float ring = exp(-pow((shore - 0.95) / 0.045, 2.0)) + exp(-pow((isle - 1.04) / 0.09, 2.0)) * 0.6;
        float crack = (1.0 - smoothstep(0.0, 0.035, abs(noise(s * 65.0 + uTime * 0.05) - 0.5))) * lake;
        fire += vec3(1.0, 0.36, 0.05) * (ring * flicker * 1.5 + crack * 0.22) + vec3(1.0, 0.8, 0.3) * pow(ring * flicker * 0.75, 3.0);
      }
    }
    vec3 L = normalize(uSun - vWorld);
    // lit like a spacecraft photo: a soft edge between day and night, the disc a little darker towards its edge
    float cs = dot(n, L);
    float diff = mix(smoothstep(-0.06, 0.35, cs) * 0.25, pow(max(cs, 0.0), 0.9), smoothstep(0.0, 0.3, cs));
    float mu = clamp(dot(normalize(vNormalW), normalize(cameraPosition - vWorld)), 0.0, 1.0);
    vec3 lit = col * (diff * 1.2 + 0.025) * mix(0.78, 1.0, pow(mu, 0.35)) + col * uFill * max(dot(n, uFillDir), 0.0);
    vec3 mirror = reflect(-L, n);
    lit += vec3(1.0, 0.95, 0.85) * gloss * pow(max(dot(mirror, normalize(cameraPosition - vWorld)), 0.0), 18.0) * 0.5 + fire;
    for (int i = 0; i < 6; i++) {
      float d = distance(s, normalize(uHot[i].xyz + 1e-5));
      lit += vec3(1.0, 0.42, 0.1) * uHot[i].w * (exp(-pow(d / 0.012, 2.0)) * 2.5 + exp(-pow(d / 0.035, 2.0)) * 0.9 + exp(-pow(d / 0.09, 2.0)) * 0.2);
    }
    gl_FragColor = vec4(lit, 1.0);
  }`;
// a map read sharply also at a slant (the most anisotropic filtering the graphics card has), with mipmaps
function sharpMap(path) {
  const t = textureLoader.load(path);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
function moonSurface({ map = null, tint = 0xffffff, sun, ice = 0 }) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(1, 128, 96),
    new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: map ? sharpMap(map) : null },
        uHasMap: { value: map ? 1 : 0 },
        uTint: { value: new THREE.Color(tint) },
        uSun: { value: sun.clone() },
        uHot: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) }, // w 0: no glow
        uIce: { value: ice },
        uSat: { value: 1 },
        uTone: { value: new THREE.Vector2(1, 1) },
        uRelief: { value: 0.06 },
        uIo: { value: 0 },
        uLake: { value: new THREE.Vector3(0, 1, 0) },
        uPit: { value: Array.from({ length: 40 }, () => new THREE.Vector4(0, 9, 0, 0.01)) },
        uRing: { value: new THREE.Vector3(0, 9, 0) },
        uFlow: { value: new THREE.Vector3(0, 9, 0) },
        uFlowEnd: { value: new THREE.Vector3(0, 9.1, 0) },
        uSlit: { value: new THREE.Vector3(0, 9, 0) },
        uSlitDir: { value: new THREE.Vector3(1, 0, 0) },
        uTime: { value: 0 },
        uFillDir: { value: new THREE.Vector3(0, 1, 0) },
        uFill: { value: new THREE.Color(0, 0, 0) },
      },
      vertexShader: ROCKY_VERTEX,
      fragmentShader: MOON_SURFACE_FRAGMENT,
    })
  );
}
// our own Jupiter (its real map, stirring clouds, the turning Great Red Spot, the haze at its edge) at the place of the map's
function ownJupiter(sun, jupiter, r) {
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(1, 128, 96),
    new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: textureLoader.load("textures/jupiter.jpg") },
        uSun: { value: sun },
        uTime: { value: 0 },
        uSpot: { value: new THREE.Vector4(RED_SPOT.u, RED_SPOT.v, RED_SPOT.a, RED_SPOT.b) },
        uScars: { value: Array.from({ length: 24 }, () => new THREE.Vector4(0, 0, 0, 0)) }, // w 0: no scar
      },
      vertexShader: ROCKY_VERTEX,
      fragmentShader: JUPITER_FRAGMENT,
    })
  );
  planet.position.copy(jupiter);
  planet.scale.setScalar(r);
  const halo = atmosphereHalo(0xcfe0ff, 0.45);
  halo.visible = false; // the edge of Jupiter is drawn by its own light (JUPITER_FRAGMENT)
  halo.position.copy(jupiter);
  halo.scale.setScalar(r * 1.035);
  halo.material.uniforms.uSun.value.copy(sun);
  return { planet, halo };
}
// the frame round a planet of the map: where it is, its radius, the way out from the Sun, a side way and up
function planetFrame(name) {
  const body = solar.bodies.find((b) => b.name === name);
  const at = body.mesh.getWorldPosition(new THREE.Vector3());
  const sun = solar.group.getWorldPosition(new THREE.Vector3());
  const r = body.mesh.geometry.parameters.radius * body.mesh.getWorldScale(new THREE.Vector3()).x;
  const out = at.clone().sub(sun).normalize();
  const side = out.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  const up = side.clone().cross(out).normalize();
  return { body, at, sun, r, out, side, up };
}

// ---- Enceladus and its fountains (the discovery "enceladus-plumes", "view:enceladus")
// Beside Saturn on the map (the map's Saturn and rings behind it), Enceladus in its real proportion of size to Saturn (about 500 km across,
// NASA; Saturn 9.14 radii of the Earth in the map), the distance shortened. A white moon of ice, the most reflective body in the Solar
// System (NASA), with four long cracks round its south pole (the "tiger stripes", NASA), and from them jets of icy particles at about
// 400 m/s (NASA), lit from behind by the Sun so they glow. The jets are drawn far bigger and denser than they would look; the caption says so.
EXHIBITS.enceladus = {
  note: "enceladusNote",
  hideSolar: true, // our own copy of Saturn stands behind; the orbits and names of the map would cross the picture
  label: () => "Enceladus",
  place() {
    const f = planetFrame("Saturn");
    const rE = (f.r * (250 / 6371)) / f.body.radiusEarths;
    // Enceladus to the side of Saturn (seen from the Sun), the camera beyond it: Saturn fills the back, the Sun comes from the side and a
    // little from behind, so the moon is a broad crescent and the jets at its south pole glow against the dark
    const enc = f.at.clone().addScaledVector(f.side, 3.6 * f.r).addScaledVector(f.up, 0.25 * f.r);
    const eye = enc.clone().addScaledVector(f.side, 5.2 * rE).addScaledVector(f.out, 1.6 * rE).addScaledVector(f.up, -0.6 * rE);
    this.at = { ...f, enc, rE };
    return { point: enc.clone().addScaledVector(f.up, -1.1 * rE), eye };
  },
  build(point, eye) {
    const { sun, enc, rE, at, body } = this.at;
    const model = new THREE.Group();
    const group = new THREE.Group();
    group.position.copy(enc);
    group.scale.setScalar(rE);
    // the moon's north is the up of the map (Saturn's moons go round in its plane, near enough for this picture)
    const moon = moonSurface({ map: "textures/enceladus.jpg", tint: 0xffffff, sun, ice: 1 });
    moon.material.uniforms.uRelief.value = 0.01; // the relief is in the map
    moon.material.uniforms.uSat.value = 0.3; // the NASA mosaic has enhanced colours; to the eye Enceladus is nearly white
    // its real shape, drawn a little stronger: not quite round, the south pole lies lower; old impact craters in the north, four long
    // furrows with raised banks round the south pole, and small pits round some of the sources (these drawn freely)
    const bumps = mulberry(505);
    const pit = (y, size) => {
      const a = bumps() * Math.PI * 2, r = Math.sqrt(1 - y * y);
      return [new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), size, size * 0.14, size * 0.05];
    };
    const old = Array.from({ length: 150 }, (_, i) => pit(-0.25 + bumps() * 1.24, i < 8 ? 0.1 + bumps() * 0.08 : 0.018 + bumps() ** 2 * 0.07));
    const sources = [];
    const height = (p) => {
      const south = THREE.MathUtils.smoothstep(-p.y, 0.55, 0.8);
      const across = p.x * 0.8 + p.z * 0.6 + 0.03 * (noise3(p.x * 6, p.y * 6, p.z * 6) - 0.5);
      const d = Math.abs((((across * 4.2) % 1) + 1) % 1 - 0.5) / 4.2;
      const furrow = Math.abs(across) < 0.42 ? south * (-0.03 * Math.exp(-((d / 0.014) ** 2)) + 0.013 * Math.exp(-(((d - 0.032) / 0.012) ** 2))) : 0;
      const flat = 1 - 0.022 * p.y * p.y - 0.018 * south + 0.006 * (p.x * p.x - p.z * p.z);
      return flat + furrow + hollows(p, old) + hollows(p, sources) + rough(p, 7) * 0.016 + rough(p, 30) * (0.0025 + 0.007 * south);
    };
    // the night side is not black: Saturn, big and bright behind, lights it softly
    moon.material.uniforms.uFillDir.value.copy(at).sub(enc).normalize();
    moon.material.uniforms.uFill.value.setRGB(0.09, 0.075, 0.055);
    // sources along the four cracks round the south pole (where the shader draws them)
    const crack = (random) => {
      const k = Math.floor(random() * 4);
      const along = (random() - 0.5) * 1.0;
      const across = (k - 1.5) / 4.2 + (random() - 0.5) * 0.01;
      return new THREE.Vector3(across * 0.8 - along * 0.6, -Math.sqrt(1 - across * across - along * along), across * 0.6 + along * 0.8);
    };
    // the jets: many fine grains in narrow fans, and a soft glow of the finest dust round them (few big, faint points)
    // single jets along the cracks (drawn here as 48 vents, their number chosen freely): each a narrow fan
    const ventRandom = mulberry(2005);
    const vents = Array.from({ length: 48 }, () => crack(ventRandom));
    sources.push(...vents.slice(0, 22).map((v, i) => [v.clone(), 0.022 + (i % 5) * 0.006, 0.008, 0.012]));
    moon.geometry.dispose();
    moon.geometry = shapedSphere(height, IS_MOBILE ? 360 : 720); // fine enough to stay round when flown close by
    for (const v of vents) v.multiplyScalar(height(v));
    const jets = plumes(vents, IS_MOBILE ? 12000 : 36000, { speed: 0.5, life: 4.5, cone: 0.07, size: 1.4, max: 2.5, color: 0xf4f9ff, forward: 1, pulse: 1 });
    jets.material.uniforms.uColor.value.multiplyScalar(1.8);
    const haze = plumes([crack], IS_MOBILE ? 500 : 1200, { speed: 0.4, life: 6, cone: 0.2, size: 26, max: 60, color: 0x223040, forward: 1 });
    for (const p of [jets, haze]) p.material.uniforms.uScale.value = eye.distanceTo(enc);
    group.add(moon, jets, haze);
    // our own Saturn: a copy of the map's, with its rings, where the map has it (the map itself is hidden)
    const saturn = body.mesh.clone(true);
    body.mesh.matrixWorld.decompose(saturn.position, saturn.quaternion, saturn.scale);
    saturn.traverse((o) => {
      if (o.isSprite) o.visible = false;
    });
    const light = new THREE.DirectionalLight(0xfff4e0, 2.2);
    light.position.copy(sun);
    light.target = saturn;
    model.add(group, saturn, light);
    // behind the button: a flight through the fountains (Cassini really flew through them; on 28 October 2015 at 49 km, NASA). Round the
    // camera's way glittering grains of ice stream outwards from the south pole.
    const random = mulberry(49);
    const dot = document.createElement("canvas");
    dot.width = dot.height = 64;
    const g = dot.getContext("2d");
    const soft = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    soft.addColorStop(0, "rgba(255,255,255,1)");
    soft.addColorStop(0.45, "rgba(205,232,255,0.55)");
    soft.addColorStop(1, "rgba(180,215,255,0)");
    g.fillStyle = soft;
    g.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(dot);
    // three sizes of grain, many fine and few coarse
    const crystals = new THREE.Group();
    for (const [share, size] of [[1, 0.006], [0.25, 0.012], [0.03, 0.028]]) {
      const grains = Array.from({ length: Math.round((IS_MOBILE ? 3500 : 9000) * share) }, () => {
        const v = vents[Math.floor(random() * vents.length)];
        const spread = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.55 * random() + 0.06);
        return { v, dir: v.clone().normalize().add(spread).add(new THREE.Vector3(0, -0.7, 0)).normalize(), phase: random(), speed: 0.05 + random() ** 2 * 0.2, own: random() };
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(grains.length * 3), 3));
      geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(grains.length * 3), 3));
      const points = new THREE.Points(geometry, new THREE.PointsMaterial({ map, size: rE * size, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      points.frustumCulled = false;
      points.userData.grains = grains;
      crystals.add(points);
    }
    group.add(crystals);
    const h = eye.clone().sub(enc).setY(0).normalize();
    const words = ({ de: ["▶ Durch die Fontäne fliegen", "■ Stopp"], ja: ["▶ 噴出の中を飛ぶ", "■ 停止"], bg: ["▶ Полет през гейзерите", "■ Стоп"] })[lang] ?? ["▶ Fly through the fountain", "■ Stop"];
    let nearest = 0;
    const button = toggleButton(model, words[0], words[1], (going) => {
      if (going) {
        nearest = controls.minDistance;
        controls.minDistance = rE * 0.1;
        flight = null;
        model.userData.from = { position: camera.position.clone(), target: controls.target.clone() };
      } else {
        controls.minDistance = nearest;
        flyToView({ position: eye.clone(), target: point.clone() }, 3000);
      }
    });
    model.userData = { moon, jets, haze, enc, rE, h, crystals, button, on: null, off: null, from: null, near: rE * 0.02, sunDir: sun.clone().sub(enc).normalize() };
    // the middle stage of the story flies through the fountains by itself, the others look from outside
    // once started, the flight makes its two rounds also while the story goes on
    // the ocean: the moon cut in half, the cut face towards the camera. Radius 250 km, ice about 20 to 25 km thick on average and only 1 to 5 km
    // at the south pole, a rocky core below the ocean (NASA). How deep the ocean is there, and the warm springs, are drawn schematically.
    const cut = new THREE.Group();
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.985, 96, 64, Math.PI, Math.PI), moon.material);
    const face = document.createElement("canvas");
    face.width = face.height = 1024;
    const f = face.getContext("2d");
    const disc = (r, y, paint) => {
      f.fillStyle = paint;
      f.beginPath();
      f.arc(512, y, r, 0, Math.PI * 2);
      f.fill();
    };
    disc(512, 512, "#e8f2fb"); // the ice
    const water = f.createRadialGradient(512, 512, 250, 512, 512, 490);
    water.addColorStop(0, "#0a2f5e");
    water.addColorStop(1, "#2b93c9");
    disc(468, 512 + 34, water); // the ocean, nearer the surface in the south: there the ice is thin
    const rock = f.createRadialGradient(512, 470, 30, 512, 512, 350);
    rock.addColorStop(0, "#8a6a50");
    rock.addColorStop(1, "#3d2e25");
    disc(345, 512, rock);
    const speck = mulberry(90);
    for (let i = 0; i < 900; i++) {
      const a = speck() * Math.PI * 2, r = Math.sqrt(speck()) * 340;
      f.fillStyle = speck() < 0.5 ? "rgba(255,220,180,0.12)" : "rgba(0,0,0,0.22)";
      f.beginPath();
      f.arc(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 3 + speck() * 9, 0, Math.PI * 2);
      f.fill();
    }
    for (const x of [-130, -45, 55, 140]) {
      // warm water rising from the floor of the ocean
      const y = 512 + Math.sqrt(345 * 345 - x * x);
      const warm = f.createLinearGradient(0, y, 0, y + 105);
      warm.addColorStop(0, "rgba(255,170,70,0.95)");
      warm.addColorStop(1, "rgba(255,170,70,0)");
      f.fillStyle = warm;
      f.beginPath();
      f.moveTo(512 + x - 8, y - 4);
      f.lineTo(512 + x - 26, y + 105);
      f.lineTo(512 + x + 26, y + 105);
      f.lineTo(512 + x + 8, y - 4);
      f.fill();
    }
    f.textAlign = "center";
    f.font = "700 54px system-ui, sans-serif";
    f.lineWidth = 10;
    f.strokeStyle = "rgba(0,0,0,0.65)";
    f.fillStyle = "#ffffff";
    const names = find4(["Ice", "Ocean", "Rocky core", "warm springs?"], ["Eis", "Ozean", "Gesteinskern", "warme Quellen?"], ["氷", "海", "岩石の核", "熱水噴出孔？"], ["Лед", "Океан", "Скално ядро", "топли извори?"]);
    for (const [i, y] of [66, 135, 520, 790].entries()) {
      f.strokeText(names[i], 512, y);
      f.fillText(names[i], 512, y);
    }
    const map2 = new THREE.CanvasTexture(face);
    map2.colorSpace = THREE.SRGBColorSpace;
    map2.anisotropy = 4;
    cut.add(back, new THREE.Mesh(new THREE.CircleGeometry(0.985, 128), new THREE.MeshBasicMaterial({ map: map2 })));
    const towards = eye.clone().sub(enc).setY(0).normalize();
    cut.rotation.y = Math.atan2(towards.x, towards.z);
    cut.visible = false;
    group.add(cut);
    model.userData.stage = (id) => {
      const open = id === "enceladusocean";
      cut.visible = open;
      moon.visible = !open;
      if (exhibit?.model === model) exhibit.marks[1].visible = !open; // the name would lie across the names in the cut
      if (id === "enceladusfly") return setTimeout(() => exhibit?.model === model && setToggle(model, true), 600);
      if (open) {
        setToggle(model, false);
        const from = towards.clone().multiplyScalar(rE * (camera.aspect < 0.9 ? 5 : 4.2)).add(enc);
        flyToView({ position: from, target: enc.clone() }, 3500);
      } else if (model.userData.opened) flyToView({ position: eye.clone(), target: point.clone() }, 3000);
      model.userData.opened = open;
    };
    return model;
  },
  step(model, t, now) {
    const { jets, haze, enc, sunDir } = model.userData;
    jets.material.uniforms.uTime.value = haze.material.uniforms.uTime.value = now;
    // brighter when the Sun shines from behind them, towards the camera
    const toCam = camera.position.clone().sub(enc).normalize();
    jets.material.uniforms.uBright.value = haze.material.uniforms.uBright.value = 0.6 + 1.4 * Math.max(0, -sunDir.dot(toCam));
    // the flight: loops under the south pole, twice a round right through the fountains, until "stop"
    const { rE, h, crystals, on, off, from } = model.userData;
    const clock = performance.now();
    const fade = on === null ? 0 : off === null ? Math.min(1, (clock - on) / 2000) : Math.max(0, 1 - (clock - off) / 2000);
    crystals.visible = fade > 0;
    if (!crystals.visible) return;
    for (const points of crystals.children) {
      const position = points.geometry.attributes.position.array;
      const color = points.geometry.attributes.color.array;
      for (const [i, c] of points.userData.grains.entries()) {
        const k = (c.phase + now * c.speed) % 1;
        const way = k * 2.1;
        const wob = 0.05 * k;
        position[i * 3] = c.v.x + c.dir.x * way + Math.sin(now * 1.3 + c.own * 40) * wob;
        position[i * 3 + 1] = c.v.y + c.dir.y * way + Math.sin(now * 0.9 + c.own * 71) * wob;
        position[i * 3 + 2] = c.v.z + c.dir.z * way + Math.cos(now * 1.1 + c.own * 23) * wob;
        // puffs: each source in its own rhythm, each grain glints now and then
        const puff = Math.max(0.08, Math.sin((now - way / 0.5) * (0.6 + (Math.abs(c.v.x * 7.3) % 1)) + c.v.z * 30)) ** 2;
        const light = puff * (1 - k) * Math.min(1, k * 14) * (0.5 + 0.5 * c.own + (Math.sin(now * 5 + c.own * 90) > 0.96 ? 1.5 : 0));
        color[i * 3] = light * 0.85;
        color[i * 3 + 1] = light * 0.93;
        color[i * 3 + 2] = light;
      }
      points.geometry.attributes.position.needsUpdate = points.geometry.attributes.color.needsUpdate = true;
      points.material.opacity = fade * 0.95;
    }
    if (off !== null) return;
    const x = (clock - on) / 1000;
    const across = new THREE.Vector3(-h.z, 0, h.x);
    const at = (a) => h.clone().multiplyScalar(2.6 * Math.cos(a)).addScaledVector(across, 0.55 * Math.sin(a)).setY(-1.5 - 0.12 * Math.cos(2 * a));
    const a = REDUCED_MOTION ? 1.2 : x * 0.36;
    if (a > Math.PI * 4) {
      // two rounds are done: a long, soft way back to where one looked from
      setToggle(model, false);
      if (flight) flight.ms = 9000;
      return;
    }
    const place = at(a).multiplyScalar(rE).add(enc);
    const ahead = at(a + 0.55).lerp(new THREE.Vector3(0, -1.15, 0), 0.75).multiplyScalar(rE).add(enc);
    const blend = THREE.MathUtils.smoothstep(x, 0, 3.5); // from where the camera stood, softly onto the path
    camera.position.copy(from.position).lerp(place, blend);
    controls.target.copy(from.target).lerp(ahead, blend);
    camera.lookAt(controls.target);
  },
};

// ---- Io, the moon of volcanoes (the discovery "io-volcanoes", "view:io")
// Beside our own Jupiter (as at Europa), Io in its real proportion of size to Jupiter (1,821.5 km, JPL, moons.js), the distance shortened.
// Its real map (textures/io.jpg); hundreds of volcanoes (NASA): here a few glowing spots of lava, brightest on the night side, and fountains
// of gas and dust that rise and fall back in an umbrella (lava fountains dozens of km high, NASA; the plumes here are drawn freely and much
// bigger). The caption says so.
// The landing at the big lava lake of Io (button in "view:io"). An artist's picture after what NASA tells of Loki Patera: a lake of molten
// silicate lava with islands of dark crust, hot along its shores, volcanoes round it. Io has next to no air: only the glow of the lava
// lies low over the horizon. Jupiter stands as large as seen from Io, here as a crescent. Shapes, sizes and fountains are drawn freely.
function ioLakeScene() {
  const scene = new THREE.Group();
  const wobble = (x, z, k) => noise3(x * k, z * k, k * 7.1) - 0.5;
  const isles = [[-11, -12, 1.6], [13, -17, 2.2], [3, -21, 0.9]];
  const cones = [[-13, -36, 5.5, 9], [17, -37, 6.5, 10], [-30, -22, 4, 8]]; // place, height, foot
  // how far inside the lake a place lies (negative on land): from the outer shore and from the islands
  const shore = (x, z) => {
    const a = Math.atan2(z, x);
    let d = 28 + 5 * wobble(Math.cos(a), Math.sin(a), 2.3) + 2.5 * wobble(x, z, 0.22) - Math.hypot(x, z);
    for (const [ix, iz, r] of isles) d = Math.min(d, Math.hypot(x - ix, z - iz) - r - 1.2 * wobble(x, z, 0.8));
    return d;
  };
  // islands of rock beside the way of the camera: place, radius, height
  const rocks = [[-5.4, 3, 1.7, 2], [5.2, -2, 2, 2.6], [-8.2, -6.5, 2.8, 3.6], [4.4, 9.5, 1.3, 1.3], [1.9, -13.5, 1.5, 2.2], [-3.9, 12, 0.9, 0.9], [11, 5, 2.4, 3]];
  const edge = (k, a) => 1 + 0.75 * wobble(Math.cos(a) + k * 3.1, Math.sin(a), 1.7) + 0.3 * wobble(Math.cos(a), Math.sin(a) + k, 5);
  const sheet = (size, parts) => new THREE.PlaneGeometry(size, size, parts, parts).rotateX(-Math.PI / 2);
  const ground = sheet(190, IS_MOBILE ? 300 : 460);
  const at = ground.attributes.position;
  const top = (x, z) => {
    const land = -shore(x, z), far = Math.hypot(x, z);
    let y = -0.7;
    if (land > 0) {
      y = -0.7 + 1.2 * THREE.MathUtils.smoothstep(land, 0, 0.9) + 0.9 * wobble(x, z, 0.4) + 0.4 * Math.abs(wobble(x, z, 1.8)) + 0.15 * wobble(x, z, 5);
      y += THREE.MathUtils.smoothstep(far, 40, 56) * Math.max(0, wobble(x, z, 0.07) + 0.05) * 22; // mountains far off
      for (const [cx, cz, tall, foot] of cones) {
        const d = Math.hypot(x - cx, z - cz) / foot;
        if (d < 1) y += tall * (1 - d) ** 1.6 * (1 + 0.5 * wobble(x, z, 0.9)) - (d < 0.12 ? (0.12 - d) * 8 : 0);
      }
    }
    return y - far * far * 0.0007; // a small world: the ground falls away
  };
  for (let i = 0; i < at.count; i++) at.setY(i, top(at.getX(i), at.getZ(i)));
  ground.computeVertexNormals();
  const normal = ground.attributes.normal;
  const colors = new Float32Array(at.count * 3);
  const c = new THREE.Color(), light = new THREE.Vector3(0.6, 0.35, -0.7).normalize(), n = new THREE.Vector3();
  const rock = new THREE.Color(0x24100a), rust = new THREE.Color(0x4a1c0a), haze = new THREE.Color(0x3a0f06), glow = new THREE.Color(0xff5a0c);
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), land = -shore(x, z);
    c.copy(rock).lerp(rust, THREE.MathUtils.smoothstep(wobble(x, z, 0.3), -0.05, 0.2));
    n.fromBufferAttribute(normal, i);
    c.multiplyScalar((0.45 + 1.5 * Math.max(0, n.dot(light)) ** 2) * (1 + 1.1 * wobble(x, z, 2.5) + 0.7 * wobble(x, z, 7)));
    const heat = Math.exp(-Math.max(0, land) * 1.4) * (1 - THREE.MathUtils.smoothstep(at.getY(i), -0.3, 0.9)); // lit by the lava
    c.r += glow.r * heat * 0.45;
    c.g += glow.g * heat * 0.45;
    c.lerp(haze, THREE.MathUtils.smoothstep(Math.hypot(x, z), 30, 80) * 0.6); // far shapes sink into the glow
    colors.set([c.r, c.g, c.b], i * 3);
  }
  ground.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const lake = sheet(72, IS_MOBILE ? 180 : 280);
  const place = lake.attributes.position;
  lake.setAttribute("aShore", new THREE.BufferAttribute(Float32Array.from({ length: place.count }, (_, i) => {
    const x = place.getX(i), z = place.getZ(i);
    // the lava is hot round the islands too
    return rocks.reduce((d, [rx, rz, r], k) => Math.min(d, Math.max(0, Math.hypot(x - rx, z - rz) - r * edge(k, Math.atan2(z - rz, x - rx))) * 0.9 + 0.12), shore(x, z));
  }), 1));
  for (let i = 0; i < place.count; i++) place.setY(i, -(place.getX(i) ** 2 + place.getZ(i) ** 2) * 0.0007);
  const lava = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: "attribute float aShore; varying float vShore; varying vec2 vAt; varying float vFar; void main() { vShore = aShore; vAt = position.xz; vec4 mv = modelViewMatrix * vec4(position, 1.0); vFar = length(mv.xyz) / length(modelMatrix[0].xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: `
      uniform float uTime;
      varying float vShore, vFar;
      varying vec2 vAt;
      ${NOISE_GLSL}
      float f2(vec2 p, float t) { return fbm(vec3(p, t)); }
      vec2 h2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      // plates of crust: x is the way to the nearest crack, y a number of the plate
      vec2 plates(vec2 p, float t) {
        vec2 cell = floor(p), f = fract(p), best = vec2(0.0);
        float d1 = 8.0, d2 = 8.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 g = vec2(float(i), float(j)), o = h2(cell + g);
          float d = length(g + 0.5 + 0.38 * sin(t + 6.2831 * o) - f);
          if (d < d1) { d2 = d1; d1 = d; best = o; } else if (d < d2) d2 = d;
        }
        return vec2(d2 - d1, best.x);
      }
      void main() {
        if (vShore < -0.3) discard;
        float t = uTime;
        vec2 flow = vec2(f2(vAt * 0.12, t * 0.03), f2(vAt * 0.12 + 17.0, t * 0.03)) - 0.5;
        vec2 p = vAt + flow * 7.0 + vec2(t * 0.1, t * 0.06);
        vec2 jag = vec2(f2(p * 1.7, 2.0), f2(p * 1.7 + 9.0, 2.0)) - 0.5;   // the cracks run ragged
        vec2 big = plates(p * 0.34 + jag * 0.55, t * 0.05);
        vec2 small = plates(p * 1.25 + jag * 0.9, t * 0.09);
        float grain = f2(p * 3.4, t * 0.05);
        float fine = noise(vec3(p * 13.0, t * 0.4));
        float broad = f2(p * 0.11 + 5.0, t * 0.025);                     // where the lake wells up and tears its skin
        float open_ = smoothstep(0.56, 0.7, broad) + exp(-max(vShore, 0.0) * 0.8);
        // the crust: nearly black, with a dull red where it is thin and young
        float heat = 0.04 + 0.2 * smoothstep(0.35, 0.8, f2(p * 0.55, t * 0.02)) * (0.4 + big.y) + (grain - 0.5) * 0.18;
        // wide bright cracks between the big plates, hair cracks inside them
        float wide = 0.025 + 0.11 * smoothstep(0.4, 0.75, f2(p * 0.7, t * 0.06)) + 0.2 * open_;
        float crack = 1.0 - smoothstep(0.0, wide, big.x);
        heat += crack * (0.95 + 0.45 * fine) + exp(-big.x / (wide * 3.0)) * 0.22;
        heat += (1.0 - smoothstep(0.0, 0.035 + 0.05 * open_, small.x)) * (0.18 + 0.5 * smoothstep(0.42, 0.7, broad));
        // open, churning lava
        heat = mix(heat, 0.78 + (f2(p * 2.1, t * 0.22) - 0.5) * 1.9 + (fine - 0.5) * 0.3, clamp(open_, 0.0, 1.0) * 0.85);
        heat *= 1.0 + 0.07 * sin(t * 1.7 + big.y * 40.0);
        vec3 col = mix(vec3(0.018, 0.012, 0.012), vec3(0.2, 0.022, 0.004), smoothstep(0.1, 0.38, heat));
        col = mix(col, vec3(0.78, 0.13, 0.0), smoothstep(0.38, 0.66, heat));
        col = mix(col, vec3(1.0, 0.48, 0.02), smoothstep(0.66, 0.92, heat));
        col = mix(col, vec3(1.0, 0.86, 0.42), smoothstep(0.95, 1.28, heat));
        // the glassy skin of the crust catches a little of the light of the sky
        col += vec3(0.07, 0.075, 0.09) * smoothstep(0.52, 0.8, f2(p * 1.1 + jag, 7.0)) * (0.5 + fine) * (1.0 - smoothstep(0.15, 0.4, heat));
        col = mix(col, vec3(0.2, 0.045, 0.015), smoothstep(14.0, 70.0, vFar) * 0.7);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const g = dot.getContext("2d");
  const soft = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  soft.addColorStop(0, "rgba(255,255,255,1)");
  soft.addColorStop(0.35, "rgba(255,255,255,0.55)");
  soft.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = soft;
  g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(dot);
  const random = mulberry(1610);
  const sprite = (color, opacity, w, h, x, y, z) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.set(w, h, 1);
    s.position.set(x, y, z);
    scene.add(s);
    return s;
  };
  // fire fountains: from the craters of the volcanoes (high) and from the lake close by (low splashes); each drop leaves a streak
  const vents = [
    ...cones.map(([x, z, tall]) => ({ x, y: top(x, z) + 0.2, z, high: tall * 0.85, wide: tall * 0.6 })),
    { x: -1.9, y: 0, z: -3.5, high: 1.3, wide: 0.6 },
    { x: -3.6, y: 0, z: -9, high: 2, wide: 1.1 },
    { x: 4.2, y: 0, z: -8.5, high: 2.6, wide: 1.4 },
    { x: -6, y: 0, z: -17, high: 1.8, wide: 1 },
    { x: 8, y: 0, z: 1, high: 1.5, wide: 1 },
  ];
  const PULL = 3.2; // how fast they fall, in the units of the scene
  const drops = Array.from({ length: IS_MOBILE ? 900 : 2200 }, (_, i) => {
    const v = vents[i % vents.length];
    const rise = Math.sqrt(2 * PULL * v.high) * (0.35 + 0.65 * random() ** 0.6);
    const a = random() * Math.PI * 2, out = random() ** 1.5 * v.wide * 0.9;
    const life = (2 * rise) / PULL;
    return { v, rise, life, vx: (Math.cos(a) * out) / life * 1.7, vz: (Math.sin(a) * out) / life * 1.7, off: (i % 3) * 0.37 + random() * 0.3, wait: 1.12, size: 0.011 + 0.072 * random() ** 4 };
  });
  const spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), drops.length);
  spray.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  spray.frustumCulled = false;
  const clot = new THREE.Object3D(), way = new THREE.Vector3(), upright = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
  const flames = vents.map((v) => [sprite(0xff5a08, 0.55, v.wide * 3.6, v.high * 1.3, v.x, v.y + v.high * 0.2, v.z), sprite(0xffd27a, 0.55, v.wide * 1.1, v.high * 0.5, v.x, v.y + v.high * 0.1, v.z)]);
  // gas and fine ash rising from the craters, drifting off
  const puffs = cones.flatMap(([x, z], k) => {
    const foot = top(x, z);
    return Array.from({ length: 7 }, (_, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: 0x1c0d0a, transparent: true, depthWrite: false }));
      scene.add(s);
      return { s, x, y: foot, z, phase: i / 7 + k * 0.05 };
    });
  });
  const rockLook = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: "varying vec3 vObj; varying float vFar; void main() { vObj = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vFar = length(mv.xyz) / length(modelMatrix[0].xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: `
      varying vec3 vObj;
      varying float vFar;
      ${NOISE_GLSL}
      float skin(vec3 p) { return fbm(p * 3.1) * 0.7 + (1.0 - abs(noise(p * 8.0) - 0.5) * 2.0) * 0.18 + noise(p * 27.0) * 0.07; }
      void main() {
        // the facets of the broken rock, roughened by a finer grain
        vec3 n = normalize(cross(dFdx(vObj), dFdy(vObj)));
        float h = skin(vObj);
        vec2 e = vec2(0.03, 0.0);
        n = normalize(n - (vec3(skin(vObj + e.xyy), skin(vObj + e.yxy), skin(vObj + e.yyx)) - h) * 5.0);
        float up = clamp(n.y, 0.0, 1.0);
        float sun = max(dot(n, normalize(vec3(0.6, 0.55, 0.35))), 0.0);
        vec3 base = mix(vec3(0.016, 0.012, 0.012), vec3(0.085, 0.056, 0.043), smoothstep(0.35, 0.75, fbm(vObj * 1.6 + 3.0)));
        base = mix(base, vec3(0.28, 0.1, 0.035), smoothstep(0.56, 0.72, fbm(vObj * 2.4 + 11.0)) * 0.8);   // rusty crust
        float frost = smoothstep(0.55, 0.75, fbm(vObj * 3.3 + 21.0)) * smoothstep(0.35, 0.9, up) * smoothstep(0.05, 0.18, vObj.y);
        base = mix(base, vec3(0.78, 0.6, 0.17), frost);                                                   // sulfur settled on top
        vec3 col = base * (0.25 + 1.5 * sun) + vec3(0.022, 0.027, 0.045) * up * (0.4 + h);
        col += vec3(0.5, 0.55, 0.65) * pow(sun, 14.0) * smoothstep(0.5, 0.7, noise(vObj * 6.0)) * 0.16;     // glints of volcanic glass
        // the light of the lava from below, and the glowing foot where rock and lake meet
        float low = exp(-max(vObj.y, 0.0) * 9.0);
        col += vec3(1.0, 0.27, 0.02) * low * (0.08 + 0.5 * (1.0 - up)) * (0.25 + h);
        float crack = pow(1.0 - abs(noise(vObj * 4.2) - 0.5) * 2.0, 9.0);
        col += vec3(1.0, 0.45, 0.05) * crack * exp(-max(vObj.y, 0.0) * 18.0) * 1.4;
        col = mix(col, vec3(1.0, 0.62, 0.1), 1.0 - smoothstep(0.0, 0.025, vObj.y));
        col = mix(col, vec3(0.2, 0.045, 0.015), smoothstep(14.0, 70.0, vFar) * 0.7);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  rocks.forEach(([rx, rz, r, tall], k) => {
    const AROUND = IS_MOBILE ? 110 : 180, OUT = IS_MOBILE ? 36 : 60;
    const points = [], faces = [];
    for (let j = 0; j <= OUT; j++) {
      const rho = j / OUT;
      for (let i = 0; i < AROUND; i++) {
        const a = (i / AROUND) * Math.PI * 2;
        const reach = rho * r * edge(k, a);
        const x = rx + Math.cos(a) * reach, z = rz + Math.sin(a) * reach;
        const ridge = 1 - Math.abs(wobble(x + k, z, 1.3)) * 3.2;
        // steep broken sides, a craggy top with a few sharp heads, in steps like cooled flows
        let y = tall * (1 - rho ** 6) * (0.42 + 0.55 * Math.max(0, ridge) ** 2 + 0.9 * Math.max(0, wobble(x, z + k * 2, 0.9))) + 0.35 * wobble(x, z, 2.8) * (1 - rho ** 3) + 0.12 * wobble(x, z, 7);
        y = THREE.MathUtils.lerp(y, Math.round(y * 4.5) / 4.5, 0.55) / 4; // low and flat
        points.push(x, (j === OUT ? -0.25 : Math.max(0.02, y)) - (rx * rx + rz * rz) * 0.0007, z);
        if (j < OUT) {
          const p = j * AROUND + i, q = j * AROUND + ((i + 1) % AROUND);
          faces.push(p, q, p + AROUND, q, q + AROUND, p + AROUND);
        }
      }
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    shape.setIndex(faces);
    scene.add(new THREE.Mesh(shape, rockLook));
  });
  // lava running down the second volcano
  const run = [];
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    const x = cones[1][0] - k * 6 + Math.sin(k * 11) * 0.6, z = cones[1][1] + k * 7;
    run.push(new THREE.Vector3(x, top(x, z) + 0.12, z));
  }
  const stream = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run), 80, 0.16, 6), new THREE.MeshBasicMaterial({ color: 0xff7a10 }));
  // the glow that lies low over the lake
  for (let i = 0; i < 9; i++) sprite(0x8a2204, 0.16, 46, 13, -60 + i * 15, 1.5, -58);
  // Jupiter, lit from behind and the side: a thin bright crescent
  const where = new THREE.Vector3(7, 19, -70);
  const { planet, halo } = ownJupiter(new THREE.Vector3(), where, 10.5);
  const flare = sprite(0xffe0b0, 0.9, 5, 5, 0, 0, 0);
  const streak = sprite(0xffd090, 0.7, 16, 0.35, 0, 0, 0);
  scene.add(new THREE.Mesh(ground, new THREE.MeshBasicMaterial({ vertexColors: true })), new THREE.Mesh(lake, lava), stream, spray, planet, halo);
  const behind = new THREE.Vector3(-0.75, -0.45, -0.5).normalize();
  const rim = where.clone().add(new THREE.Vector3(-0.78, -0.55, 0.3).normalize().multiplyScalar(10.6));
  flare.position.copy(rim);
  streak.position.copy(rim);
  const step = (now, size) => {
    lava.uniforms.uTime.value = planet.material.uniforms.uTime.value = now;
    // the light that the planet and its rim are drawn with stands far behind it
    planet.material.uniforms.uSun.value.copy(behind).multiplyScalar(1000).add(where).multiplyScalar(size).add(scene.position);
    halo.material.uniforms?.uSun?.value.copy(planet.material.uniforms.uSun.value);
    drops.forEach((d, i) => {
      const beat = d.life * d.wait;
      const age = (now + d.off * beat) % beat;
      const k = age / d.life; // 0 thrown, 1 back in the lake
      way.set(d.vx, d.rise - PULL * age, d.vz);
      clot.position.set(d.v.x + d.vx * age, d.v.y + d.rise * age - 0.5 * PULL * age * age, d.v.z + d.vz * age);
      const thick = k > 1 ? 0 : d.size * (1 - 0.45 * k);
      clot.scale.set(thick, thick * (1 + way.length() * 0.75), thick);
      clot.quaternion.setFromUnitVectors(upright, way.normalize());
      clot.updateMatrix();
      spray.setMatrixAt(i, clot.matrix);
      const hot = Math.max(0, 1 - k) ** 1.4;
      spray.setColorAt(i, tint.setRGB(0.28 + 1.3 * hot, 0.015 + 0.85 * hot * hot, 0.3 * hot ** 5));
    });
    spray.instanceMatrix.needsUpdate = true;
    spray.instanceColor.needsUpdate = true;
    for (const { s, x, y, z, phase } of puffs) {
      const k = (phase + now * 0.045) % 1;
      s.position.set(x + k * k * 6, y + k * 11, z);
      s.scale.setScalar(1.5 + k * 7);
      s.material.opacity = 0.55 * Math.min(1, k * 6) * (1 - k);
    }
    flames.forEach(([wideGlow, core], i) => {
      const beat = 0.75 + 0.25 * Math.sin(now * (5 + i) + i * 2) + 0.15 * Math.sin(now * 13 + i);
      wideGlow.material.opacity = 0.34 * beat;
      core.scale.set(vents[i].wide * 1.1 * beat, vents[i].high * 0.55 * beat, 1);
    });
  };
  // the camera's way: down from above, right into the lake and low over the lava between the fountains, and up again
  const path = (list) => new THREE.CatmullRomCurve3(list.map((v) => new THREE.Vector3(...v)), false, "centripetal");
  const eyes = path([[6, 40, 62], [3, 11, 30], [1, 2.2, 15], [0.4, 0.95, 7], [-0.3, 0.7, 1], [0.2, 0.8, -4], [2, 6, 6], [6, 34, 54]]);
  const looks = path([[0, 0, 0], [0, 0, -6], [0, 2, -22], [0, 3.6, -30], [-1, 3.4, -32], [3, 4, -34], [0, 0, -14], [0, 0, 0]]);
  scene.visible = false;
  return { scene, step, eyes, looks };
}
const IO_FILM = 32; // seconds from leaving the orbit view to being back
EXHIBITS.io = {
  note: "ioNote",
  hideSolar: true,
  label: () => "Io",
  place() {
    const f = planetFrame("Jupiter");
    const ioKm = MOONS.Jupiter.find((m) => m.id === "Io").radiusKm;
    const rI = (f.r * (ioKm / 6371)) / f.body.radiusEarths;
    // Io beside Jupiter (seen from the Sun), the camera beyond it: Jupiter fills the back, the Sun comes from the side: half day, half night
    const io = f.at.clone().addScaledVector(f.side, 3.4 * f.r).addScaledVector(f.up, 0.15 * f.r);
    const eye = io.clone().addScaledVector(f.out, -0.7 * rI).addScaledVector(f.side, 3.4 * rI).addScaledVector(f.up, 0.55 * rI);
    this.at = { ...f, io, rI };
    return { point: io, eye };
  },
  build(point, eye) {
    const { sun, at, r, io, rI, side, out, up } = this.at;
    const group = new THREE.Group();
    const holder = new THREE.Group();
    holder.position.copy(io);
    holder.scale.setScalar(rI);
    const moon = moonSurface({ map: "textures/io.jpg", tint: 0xfff0d6, sun });
    moon.material.uniforms.uSat.value = 1.35; // the yellow, orange and rust of Io (NASA), stronger than in the pale map
    // seen from the camera: up and towards the night; a place on the disc from these (u to the night, v up)
    const view = eye.clone().sub(io).normalize();
    const edgeUp = up.clone().addScaledVector(view, -up.dot(view)).normalize();
    const night = out.clone().addScaledVector(view, -out.dot(view)).normalize();
    // Io is not quite round: Jupiter's pull stretches it. Half axes 1830.0 (towards Jupiter), 1819.2 and 1815.6 km (Galileo), true to
    // scale: under 1 per cent, too little to see
    moon.scale.set(1830.0 / 1821.6, 1815.6 / 1821.6, 1819.2 / 1821.6);
    moon.rotation.y = Math.atan2(-(at.z - io.z), at.x - io.x); // the long axis towards Jupiter
    const local = (v) => v.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -moon.rotation.y);
    const disc = (u, v) => view.clone().multiplyScalar(Math.sqrt(Math.max(0.02, 1 - u * u - v * v))).addScaledVector(night, u).addScaledVector(edgeUp, v).normalize();
    // the kinds of volcano, each with its name: a lake of lava, fire fountains from a fissure, flows with a plume, a giant plume, a mountain
    const lake = disc(-0.38, 0.3);
    const fissure = disc(-0.1, 0.9);
    const vent = disc(0.12, 0.06);
    const front = disc(0.52, -0.1);
    const pele = disc(-0.34, -0.46);
    const peak = disc(0.2, -0.72);
    const u = moon.material.uniforms;
    u.uIo.value = 1;
    u.uLake.value.copy(local(lake));
    u.uRing.value.copy(local(pele));
    u.uFlow.value.copy(local(vent));
    u.uFlowEnd.value.copy(local(front));
    u.uSlit.value.copy(local(fissure));
    u.uSlitDir.value.copy(local(night));
    // craters all over (drawn freely), clear of the named places
    const random = mulberry(1979);
    const pits = [[local(pele), 0.045], [local(vent), 0.035]];
    while (pits.length < 40) {
      const y = random() * 2 - 1, a2 = random() * Math.PI * 2;
      const p = new THREE.Vector3(Math.cos(a2) * Math.sqrt(1 - y * y), y, Math.sin(a2) * Math.sqrt(1 - y * y));
      if ([lake, fissure, vent, front, peak].some((f) => local(f).distanceTo(p) < 0.2)) continue;
      pits.push([p, 0.025 + random() ** 2 * 0.075]);
    }
    pits.forEach(([p, size], i) => u.uPit.value[i].set(p.x, p.y, p.z, size));
    // the mountains: steep, broken blocks (some of Io's mountains are higher than Everest's height above the sea); heights drawn too high
    const blocks = [[local(peak), 0.15, 0.06], [local(disc(0.5, 0.45)), 0.1, 0.035], [local(disc(-0.75, -0.05)), 0.09, 0.03], [local(disc(-0.05, 0.5)), 0.07, 0.022]];
    const flowStart = local(vent), flowWay = local(front).sub(flowStart);
    const height = (p) => {
      let h = 1 + rough(p, 4) * 0.01 + rough(p, 22) * 0.004;
      const jag = new THREE.Vector3(p.x + rough(p, 14) * 0.035, p.y + rough(p, 19) * 0.035, p.z + rough(p, 17) * 0.035);
      for (const [c, size] of pits) {
        const d = jag.distanceTo(c) / size;
        if (d > 2) continue;
        const depth = Math.min(0.016, size * 0.28);
        h += d < 1 ? THREE.MathUtils.lerp(-depth, depth * 0.45, THREE.MathUtils.smoothstep(d, 0.78, 1)) : depth * 0.45 * Math.exp(-(d - 1) * 4);
      }
      for (const [c, size, tall] of blocks) {
        const d = jag.distanceTo(c) / size + rough(p, 11) * 0.8;
        if (d < 1) h += tall * (1 - THREE.MathUtils.smoothstep(d, 0.25, 1)) * (0.75 + 1.6 * Math.abs(rough(p, 26)));
      }
      // the lake lies in a steep bowl, its island above it
      const q = jag.distanceTo(local(lake));
      if (q < 0.22) {
        h += -0.02 * (1 - THREE.MathUtils.smoothstep(q, 0.112, 0.135)) + 0.012 * Math.exp(-(((q - 0.15) / 0.022) ** 2)) + 0.017 * (1 - THREE.MathUtils.smoothstep(q, 0.035, 0.055));
      }
      // the flows lie a little raised on the ground
      const k = THREE.MathUtils.clamp(p.clone().sub(flowStart).dot(flowWay) / flowWay.lengthSq(), 0, 1);
      const off = p.distanceTo(flowStart.clone().addScaledVector(flowWay, k)) / (0.018 + 0.045 * k);
      if (off < 1.4) h += 0.005 * (1 - THREE.MathUtils.smoothstep(off, 0.7, 1.4));
      return h;
    };
    moon.geometry.dispose();
    moon.geometry = shapedSphere(height);
    // a few glowing spots on the night side
    const sites = [disc(0.8, 0.15), disc(0.62, -0.45), disc(0.7, 0.5), disc(0.45, 0.2), disc(0.9, -0.2), disc(0.35, -0.4)];
    sites.forEach((s, i) => u.uHot.value[i].set(...local(s).toArray(), 0.45));
    // what rises: the high thin umbrella of the giant plume, the low bright one at the front of the flows, the fire fountains of the fissure
    const many = (n) => (IS_MOBILE ? Math.round(n / 3) : n);
    const giant = plumes([pele], many(9000), { speed: 0.46, gravity: 0.42, life: 2.2, cone: 0.75, size: 1.3, max: 2.2, color: 0x7f9dff, pulse: 0 });
    const low = plumes([front], many(5000), { speed: 0.2, gravity: 0.27, life: 1.5, cone: 0.8, size: 1.5, max: 2.5, color: 0xe8e2cc, pulse: 0 });
    const slitSources = Array.from({ length: 9 }, (_, i) => fissure.clone().addScaledVector(night, (i - 4) * 0.015).normalize());
    const fire = plumes(slitSources, many(6000), { speed: 0.34, gravity: 0.9, life: 0.8, cone: 0.22, size: 2.2, max: 3.5, color: 0xff6a14, pulse: 1 });
    fire.material.uniforms.uColor.value.multiplyScalar(2);
    const fountains = [giant, low, fire];
    for (const p of fountains) p.material.uniforms.uScale.value = eye.distanceTo(io);
    const small = [[disc(0.45, 0.62), 0xff3410, 17, 0.45], [disc(-0.62, 0.05), 0xff2a08, 11, 0.6], [disc(0.38, -0.4), 0xff4214, 23, 0.5]].map(([where, color, period, share]) => {
      const jet = plumes([where], many(2200), { speed: 0.19, gravity: 0.34, life: 1.1, cone: 0.45, size: 1.5, max: 2.4, color, pulse: 0 });
      jet.material.uniforms.uColor.value.multiplyScalar(1.8);
      jet.material.uniforms.uScale.value = eye.distanceTo(io);
      jet.userData = { period, share };
      return jet;
    });
    // clouds of gas and dust from every volcano, each in its own rhythm
    const smoke = [lake, fissure, vent, pele, ...[[0.45, 0.62], [-0.62, 0.05], [0.38, -0.4]].map(([a, b]) => disc(a, b))].map((where, i) => {
      const puff = plumes([where], many(900), { speed: 0.12, gravity: 0.1, life: 2.6, cone: 0.5, size: 2.4, max: 4, color: 0x8e8a86, pulse: 0 });
      puff.material.uniforms.uScale.value = eye.distanceTo(io);
      puff.userData = { period: 7 + ((i * 5) % 11), offset: i * 2.9 };
      return puff;
    });
    // a ring that marks the big lake
    const lakeRing = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.185, 64), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    lakeRing.position.copy(lake).multiplyScalar(1.04);
    lakeRing.lookAt(lake.clone().multiplyScalar(2));
    holder.add(moon, ...fountains, ...small, ...smoke, lakeRing);
    const { planet, halo } = ownJupiter(sun, at, r);
    planet.rotation.y = 1.2;
    group.add(holder, planet, halo);
    const names = ({
      de: ["Großer Lavasee (wie Loki Patera)", "Feuerfontänen", "Lavaströme", "Riesenfahne", "Berg"],
      ja: ["溶岩湖", "火のカーテン", "溶岩流", "巨大噴煙", "山"],
      bg: ["Лавово езеро", "Огнени фонтани", "Лавови потоци", "Гигантски стълб", "Планина"],
    })[lang] ?? ["Big lava lake (like Loki Patera)", "Fire fountains", "Lava flows", "Giant plume", "Mountain"];
    const extraMarks = [lake, fissure, vent, pele, peak].map((dir, i) => {
      const mark = labelSprite(names[i]);
      mark.position.copy(io).addScaledVector(dir, rI * (i === 1 ? 1.2 : 1.05));
      mark.center.set(0.5, i === 4 ? 1.6 : -0.9);
      return mark;
    });
    const surface = ioLakeScene();
    const base = io.clone().addScaledVector(up, 90 * rI);
    surface.scene.position.copy(base);
    surface.scene.scale.setScalar(rI * 0.1);
    group.add(surface.scene);
    const words = find4(["▶ Land at the lava lake", "■ Back to orbit"], ["▶ Am Lavasee landen", "■ Zurück ins All"], ["▶ 溶岩湖に降りる", "■ 軌道に戻る"], ["▶ Кацане при лавовото езеро", "■ Обратно"]);
    let nearest = 0;
    const button = toggleButton(group, words[0], words[1], (going) => {
      const data = group.userData;
      if (going) {
        nearest = controls.minDistance;
        controls.minDistance = rI * 0.02;
        flight = null;
        data.from = { position: camera.position.clone(), target: controls.target.clone() };
      } else {
        controls.minDistance = nearest;
        data.show(false);
        flight = null;
        camera.position.copy(eye);
        controls.target.copy(point);
        camera.lookAt(point);
      }
    });
    const show = (down) => {
      surface.scene.visible = down;
      holder.visible = planet.visible = halo.visible = !down;
      for (const mark of extraMarks) mark.visible = !down;
      if (exhibit?.model === group) exhibit.marks[1].visible = !down;
      if (!down) document.getElementById("io-veil")?.remove();
    };
    group.userData = { moon, fountains, small, smoke, lakeRing, planet, extraMarks, near: rI * 0.05, surface, base, show, button, on: null, off: null, from: null, lake: io.clone().addScaledVector(lake, rI), above: io.clone().addScaledVector(lake, rI * 1.7) };
    group.userData.stage = (id) => id === "iolake" && setTimeout(() => exhibit?.model === group && setToggle(group, true), 600);
    return group;
  },
  step(model, t, now) {
    const { fountains, planet, moon, on, off, from, surface, base, lake, above } = model.userData;
    if (on !== null && off === null) {
      const x = (performance.now() - on) / 1000;
      let veil = document.getElementById("io-veil");
      if (!veil) {
        veil = document.createElement("div");
        veil.id = "io-veil";
        veil.innerHTML = "<div></div><small></small>";
        veil.lastChild.textContent = find4("Artist's picture: the lava lake Loki Patera", "Künstlerische Darstellung: Lavasee Loki Patera", "想像図：溶岩湖ロキ火口", "Художествена картина: лавовото езеро Локи Патера");
        document.body.append(veil);
      }
      // dive towards the lake, through black, onto the ground; at the end the same way back
      const dark = Math.max(0, 1 - Math.abs(x - 3.5) / 0.9, 1 - Math.abs(x - (IO_FILM - 2.5)) / 0.9);
      veil.firstChild.style.opacity = Math.min(1, dark * 1.5);
      const down = x > 3.5 && x < IO_FILM - 2.5;
      model.userData.show(down);
      veil.lastChild.hidden = !down;
      if (down) {
        const size = surface.scene.scale.x;
        surface.step(now, size);
        const k = REDUCED_MOTION ? 0.45 : THREE.MathUtils.clamp((x - 3.5) / (IO_FILM - 6), 0, 1);
        const way = k - Math.sin(k * Math.PI * 2) * 0.12; // slower in the middle, deep in the lake
        camera.position.copy(surface.eyes.getPoint(way)).multiplyScalar(size).add(base);
        controls.target.copy(surface.looks.getPoint(way)).multiplyScalar(size).add(base);
      } else {
        const k = THREE.MathUtils.smoothstep(x < 4 ? x / 3.5 : (IO_FILM - x) / 2.5, 0, 1);
        camera.position.copy(from.position).lerp(above, k);
        controls.target.copy(from.target).lerp(lake, k);
      }
      camera.lookAt(controls.target);
      if (x >= IO_FILM) setToggle(model, false);
    }
    for (const p of fountains) p.material.uniforms.uTime.value = now;
    for (const puff of model.userData.smoke) {
      const k = ((now + puff.userData.offset) % puff.userData.period) / puff.userData.period;
      puff.material.uniforms.uTime.value = now;
      puff.material.uniforms.uBright.value = 0.55 * THREE.MathUtils.smoothstep(k, 0, 0.15) * (1 - THREE.MathUtils.smoothstep(k, 0.4, 0.65));
    }
    model.userData.lakeRing.material.opacity = 0.55 + 0.4 * Math.sin(now * 2.4);
    for (const [i, jet] of model.userData.small.entries()) {
      const { period, share } = jet.userData;
      const k = ((now + i * 7) % period) / period; // on for its share of the time, rising and dying down softly
      const on = THREE.MathUtils.smoothstep(k, 0, 0.08) * (1 - THREE.MathUtils.smoothstep(k, share, share + 0.1));
      jet.visible = on > 0.01;
      jet.material.uniforms.uTime.value = now;
      jet.material.uniforms.uBright.value = on;
    }
    planet.material.uniforms.uTime.value = moon.material.uniforms.uTime.value = now;
    // the lava glows unsteadily
    for (const [i, h] of moon.material.uniforms.uHot.value.entries()) h.w = 0.45 * (0.7 + 0.3 * Math.sin(now * (0.7 + i * 0.3) + i));
  },
};

// ---- Comet Shoemaker-Levy 9 hits Jupiter (the discovery "shoemaker-levy-9", "view:sl9")
// Our own Jupiter at its place on the map, turning (much faster than the real day). A film of 40 seconds: the string of fragments (A to W,
// more than 20, NASA) comes in one after the other and strikes just behind the southern edge as seen from the camera; each impact flashes,
// throws a plume high above the edge (2,000 to 3,000 km, NASA), and leaves a dark ringed scar (NASA) that the turning planet then brings
// into view. Sizes and the timing are drawn freely (the real impacts took six days, 16 to 22 July 1994, NASA); the caption says so.
const SL9_FRAGMENTS = 21;
const SL9_FILM = 40;
EXHIBITS.sl9 = {
  note: "sl9Note",
  hideSolar: true,
  label: () => "Shoemaker-Levy 9",
  // The camera beside Jupiter, the Sun from the side. The fragments strike just behind the edge that the turning of the planet brings
  // towards us (the axis of our Jupiter is the up of the map), in its southern half, on the lit side: each plume rises over the edge, and
  // the scars come round into view one after the other, in a row along the same latitude (the planet turned between the impacts).
  place() {
    const f = planetFrame("Jupiter");
    const Y = new THREE.Vector3(0, 1, 0);
    const toSun = f.out.clone().negate();
    let eye, limb;
    for (const sign of [1, -1]) {
      const dir = toSun.clone().multiplyScalar(0.55).addScaledVector(f.side, 0.85 * sign).addScaledVector(Y, 0.18).normalize();
      eye = f.at.clone().addScaledVector(dir, 2.7 * f.r);
      limb = Y.clone().cross(dir).negate().normalize(); // the edge turning towards the camera
      if (limb.dot(toSun) > 0) break; // that edge on the lit side
    }
    this.at = { ...f, limb };
    return { point: f.at.clone().addScaledVector(limb, 0.55 * f.r).addScaledVector(Y, -0.4 * f.r), eye };
  },
  build(point, eye) {
    const { sun, at, r, limb } = this.at;
    const group = new THREE.Group();
    const { planet, halo } = ownJupiter(sun, at, r);
    const Y = new THREE.Vector3(0, 1, 0);
    const view = eye.clone().sub(at).normalize();
    // the point of impact, in the south. The real hits lay just out of sight of the Earth; here we look from where they can be seen (as
    // the probe Galileo could)
    const strike = limb.clone().multiplyScalar(0.42).addScaledVector(Y, -0.42).addScaledVector(view, 0.8).normalize();
    const across = view.clone().cross(Y).normalize();
    // the fragments come in from above and in front, over the edge
    const comeFrom = limb.clone().multiplyScalar(0.55).addScaledVector(Y, 0.6).addScaledVector(view, 0.35).normalize();
    const random = mulberry(1994);
    const away = at.clone().sub(sun).normalize(); // comet tails point away from the Sun
    const fragments = [];
    const rocks = new THREE.Group();
    let when = 3;
    for (let i = 0; i < SL9_FRAGMENTS; i++) {
      const hit = strike.clone().addScaledVector(Y, (random() - 0.5) * 0.07).addScaledVector(across, (random() - 0.5) * 0.06).normalize();
      const size = (0.45 + random() ** 2 * 1.3) * (i === 6 ? 1.8 : 1); // very unequal pieces, one great one (as G was)
      const rock = new THREE.Group();
      // a broken lump of ice and dust
      const geometry = new THREE.IcosahedronGeometry(1, 3);
      const position = geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let k = 0; k < position.count; k++) {
        v.fromBufferAttribute(position, k);
        v.multiplyScalar(1 + rough({ x: v.x + i, y: v.y, z: v.z }, 1.8) * 1.1);
        position.setXYZ(k, v.x * 1.3, v.y * 0.85, v.z);
      }
      geometry.computeVertexNormals();
      const core = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x8d8276, roughness: 0.95, emissive: 0x1a1612 }));
      core.scale.setScalar(size * r * 0.008);
      core.rotation.set(random() * 6, random() * 6, 0);
      const coma = glowSprite(0xcfe4ff, size * r * 0.12, 0.7);
      rock.add(core, coma);
      // the tail: puffs of dust, thinner and wider the farther out
      for (let k = 1; k <= 9; k++) {
        const puff = puffSprite(i + k, true);
        puff.material.color.set(k < 4 ? 0xcfdcf0 : 0xa8a49c);
        puff.material.opacity = 0.2 * (1 - k / 11);
        puff.material.rotation = random() * 6;
        puff.position.copy(away).multiplyScalar(r * size * 0.028 * k).add(new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(r * 0.004 * k));
        puff.scale.setScalar(r * size * (0.025 + 0.006 * k));
        rock.add(puff);
      }
      rocks.add(rock);
      // one after another, never in step
      fragments.push({ hit, time: when, rock, core, size, speed: 0.32 + random() * 0.1, off: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.05 * r) });
      when += 0.35 + random() ** 1.5 * 2.2;
    }
    // each impact: a flash, a fireball of clouds that climbs and spreads, thrown rocks; all fixed on the turning planet
    const PUFFS = IS_MOBILE ? 12 : 24, DEBRIS = IS_MOBILE ? 60 : 160;
    const dotMap = glowTexture();
    const blasts = fragments.map((frag, i) => {
      const flash = glowSprite(0xfff4dc, 0.45, 0);
      const cloud = new THREE.Group();
      for (let k = 0; k < PUFFS; k++) {
        const puff = puffSprite(i + k, k % 3 === 0);
        const spread = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5);
        puff.userData = { spread, up: 0.25 + random(), born: random() * 0.7, spin: (random() - 0.5) * 0.5, turn: random() * 6 };
        cloud.add(puff);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(DEBRIS * 3), 3));
      const debris = new THREE.Points(geometry, new THREE.PointsMaterial({ map: dotMap, color: 0xffb060, size: r * 0.012, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      debris.frustumCulled = false;
      // some fall back, the fastest fly off into space
      debris.userData.ways = Array.from({ length: DEBRIS }, (_, k) => ({ dir: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5), speed: k % 9 === 0 ? 0.2 + random() * 0.12 : 0.06 + random() * 0.09, free: k % 9 === 0 }));
      planet.add(flash, cloud, debris);
      return { flash, cloud, debris };
    });
    const light = new THREE.DirectionalLight(0xfff4e0, 2.5);
    light.position.copy(sun);
    group.add(planet, halo, rocks, light);
    group.userData = { planet, fragments, blasts, comeFrom, r, at, spin: 0.045 };
    return group;
  },
  step(model, t, now) {
    const { planet, fragments, blasts, comeFrom, r, at, spin } = model.userData;
    planet.material.uniforms.uTime.value = now;
    const f = REDUCED_MOTION ? 34 : t % SL9_FILM;
    planet.rotation.y = 1.0 + f * spin; // the planet turns; at the start of each round it is back where it was
    const scars = planet.material.uniforms.uScars.value;
    const hot = new THREE.Color(0xfff0c8), warm = new THREE.Color(0xff7a22), cold = new THREE.Color(0x4a3a30);
    const p = new THREE.Vector3(), tmp = new THREE.Vector3();
    for (const [i, frag] of fragments.entries()) {
      const before = frag.time - f;
      const local = frag.hit.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -(1.0 + frag.time * spin));
      frag.rock.visible = before > 0 && before < 10;
      if (frag.rock.visible) {
        // faster and faster as Jupiter pulls
        frag.rock.position.copy(at).addScaledVector(frag.hit, r).addScaledVector(comeFrom, r * (before * frag.speed - 0.05 * (1 - Math.exp(-before)))).addScaledVector(frag.off, Math.min(1, before));
        frag.core.rotation.x += 0.006 * (1 + (i % 3));
      }
      const after = -before;
      const { flash, cloud, debris } = blasts[i];
      flash.visible = after > 0 && after < 1.6;
      if (flash.visible) {
        flash.position.copy(local).multiplyScalar(1.03);
        flash.scale.setScalar((0.12 + 0.3 * Math.min(1, after * 3)) * (0.6 + 0.4 * frag.size));
        flash.material.opacity = (1 - after / 1.6) ** 1.5;
      }
      cloud.visible = after > 0 && after < 12;
      if (cloud.visible)
        for (const puff of cloud.children) {
          const { spread, up, born, spin: turn, turn: start } = puff.userData;
          const a = after - born;
          puff.visible = a > 0;
          if (!puff.visible) continue;
          // climbs fast, slows, sinks and spreads out flat over the clouds
          const rise = 0.24 * frag.size ** 0.5 * up * Math.max(0, Math.sin(Math.min(1, a / 7) * Math.PI * 0.85));
          const wide = (0.04 + 0.13 * (1 - Math.exp(-a / 3))) * frag.size ** 0.5;
          p.copy(spread).addScaledVector(local, -spread.dot(local));
          puff.position.copy(local).multiplyScalar(1.01 + rise).addScaledVector(p, wide * 1.6);
          puff.scale.setScalar((0.05 + 0.13 * (1 - Math.exp(-a / 2))) * (0.6 + 0.4 * frag.size));
          puff.material.rotation = start + turn * a;
          puff.material.color.copy(hot).lerp(warm, Math.min(1, a / 1.2)).lerp(cold, THREE.MathUtils.smoothstep(a, 1.2, 4.5));
          puff.material.opacity = Math.min(1, a * 6) * (1 - THREE.MathUtils.smoothstep(a, 5, 11)) * (puff.material.blending === THREE.AdditiveBlending ? 0.9 * Math.exp(-a / 3) : 0.55);
        }
      debris.visible = after > 0 && after < 9;
      if (debris.visible) {
        const array = debris.geometry.attributes.position.array;
        for (const [k, way] of debris.userData.ways.entries()) {
          tmp.copy(way.dir).addScaledVector(local, -way.dir.dot(local)).multiplyScalar(1.5).add(local).normalize();
          const high = way.free ? way.speed * after : way.speed * after - 0.018 * after * after;
          p.copy(local).addScaledVector(tmp, way.speed * after).multiplyScalar((1.005 + Math.max(-0.01, high * 0.4)) / Math.hypot(1, way.speed * after * 0.5));
          array.set([p.x, p.y, p.z], k * 3);
        }
        debris.geometry.attributes.position.needsUpdate = true;
        debris.material.opacity = 1 - THREE.MathUtils.smoothstep(after, 4, 9);
      }
      const wide = THREE.MathUtils.clamp(0.15 + 0.75 * frag.size, 0.45, 2.3); // small and great pieces, small and great scars
      if (after > 0.5) scars[i].set(local.x * wide, local.y * wide, local.z * wide, Math.min(1, (after - 0.5) / 3) * Math.min(1, 0.5 + 0.4 * frag.size));
      else scars[i].w = 0;
    }
  },
};

// ---- The Ring Nebula, M57 (the discovery "ring-nebula", "view:ringneb")
// Its place from NASA/IPAC NED, about 2,500 light years away (ESA/Webb). The camera stays near the Earth and looks there, as at the Crab Nebula. A
// volume of glowing gas: a distorted doughnut seen nearly from its pole, with a barrel of material reaching away from us (ESA/Webb), a faint
// fill inside it, a dense ring with a fine structure of threads at its inner edge and many small dark clumps (some 20,000 globules, ESA/Webb),
// about ten faint concentric arcs outside it (ESA/Webb), and the hot dying star in the middle. The colours are drawn freely (the page does
// not name them); the caption says so.
const RINGNEB_STEPS = IS_MOBILE ? 28 : 56;
const RINGNEB_FRAGMENT = `
  uniform float uTime;
  uniform float uOn;     // 0 before the star has thrown off its shell, 1 the nebula as we see it
  uniform vec3 uEye;
  varying vec3 vLocal;
  ${NOISE_GLSL}
  vec3 hash3(vec3 p) { return vec3(hash(p), hash(p + 17.13), hash(p + 31.71)); }
  float clumps(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    float best = 9.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
      vec3 g = vec3(float(x), float(y), float(z));
      best = min(best, length(g + hash3(i + g) - f));
    }
    return 1.0 - smoothstep(0.08, 0.22, best);
  }
  void main() {
    vec3 ro = uEye;
    vec3 rd = normalize(vLocal - uEye);
    float b = dot(ro, rd);
    float h = b * b - (dot(ro, ro) - 1.0);
    if (h < 0.0) discard;
    h = sqrt(h);
    float t0 = max(-b - h, 0.0);
    float t1 = -b + h;
    float dt = (t1 - t0) / float(${RINGNEB_STEPS});
    float t = t0 + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 col = vec3(0.0);
    float T = 1.0;
    for (int i = 0; i < ${RINGNEB_STEPS}; i++) {
      vec3 p = ro + rd * t;
      float rc = length(p.xy * vec2(1.0, 1.25));                 // round the axis of the barrel (z, towards us), a little oval
      float z = p.z;
      float wob = 0.05 * (noise(p * 4.0) - 0.5);
      // the barrel: a thick ring, long along z
      float ring = exp(-pow((rc - 0.5 - wob) / 0.075, 2.0)) * exp(-pow(z / 0.32, 2.0)) * (1.0 + 0.6 * smoothstep(0.5, 0.42, rc));
      float inner = exp(-pow(rc / 0.44, 6.0)) * exp(-pow(z / 0.3, 2.0));
      float threads = pow(noise(vec3(atan(p.y, p.x) * 9.0, rc * 18.0, z * 3.0)), 3.0);
      // about ten faint arcs outside the ring
      float arcs = smoothstep(0.6, 1.0, 0.5 + 0.5 * sin(rc * 62.0 + noise(p * 2.0) * 2.0)) * smoothstep(0.6, 0.66, rc) * (1.0 - smoothstep(0.88, 0.98, rc)) * exp(-pow(z / 0.4, 2.0));
      vec3 ringCol = mix(vec3(1.0, 0.85, 0.45), vec3(1.0, 0.38, 0.2), smoothstep(0.45, 0.58, rc)); // yellow inside, orange red outside
      vec3 e = ringCol * ring * (0.5 + 1.8 * threads) * 0.9 + vec3(0.25, 0.6, 0.7) * inner * 0.22 + vec3(0.9, 0.45, 0.4) * arcs * 0.12;
      // dark clumps at the inner edge of the ring
      float dark = clumps(p * 22.0) * exp(-pow((rc - 0.4) / 0.08, 2.0)) * exp(-pow(z / 0.5, 2.0));
      col += T * e * dt;
      T *= exp(-dark * 18.0 * dt);
      t += dt;
    }
    gl_FragColor = vec4(1.0 - exp(-col * 1.3), 1.0 - T) * uOn;
  }`;
// the place from NASA/IPAC NED (SIMBAD did not answer), the distance from ESA/Webb
const RINGNEB = { ra: 283.3958894, dec: 33.02857179, ly: 2500 };
EXHIBITS.ringneb = {
  note: "ringnebNote",
  pixelRatio: 1,
  hideSolar: true,
  label: () => `${({ de: "Ringnebel", ja: "環状星雲", bg: "Пръстеновидната мъглявина" })[lang] ?? "Ring Nebula"} · ${fmt(RINGNEB.ly, 0)} ${UI[lang].lightYears}`,
  place() {
    const point = skyPoint(RINGNEB);
    return { point, eye: skyEye(point) };
  },
  build(point, eye) {
    const group = new THREE.Group();
    const cloud = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uOn: { value: 1 }, uEye: { value: new THREE.Vector3() } },
        vertexShader: LOCAL_VERTEX,
        fragmentShader: RINGNEB_FRAGMENT,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      })
    );
    const star = starGlow(0xe6f0ff, 1);
    const tilt = new THREE.Group(); // nearly pole-on, a little tilted, turning slowly
    tilt.add(cloud, star);
    group.add(tilt);
    group.position.copy(point);
    const size = point.distanceTo(eye) * Math.tan((IS_MOBILE ? 14 : 20) * DEG);
    group.scale.setScalar(size);
    group.lookAt(eye);
    tilt.rotation.set(0.16, 0.1, 0);
    for (const layer of star.children) layer.material.uniforms.uSize.value *= size * 0.06;
    // the story before the nebula (an artist's film, thousands of years in seconds): the star swells to a red giant, pulses and sheds its
    // outer layers as a slow wind in puffs, and its hot core is left as a white dwarf. No explosion.
    const giant = starSurface({ hot: 0xffc080, mid: 0xe8561c, cool: 0x7a1c08, cells: 3, spots: 0.1 });
    const random = mulberry(57);
    const shed = new THREE.Group();
    for (let i = 0; i < (IS_MOBILE ? 90 : 200); i++) {
      const puff = puffSprite(i, true);
      const y = random() * 1.4 - 0.7, a = random() * Math.PI * 2; // mostly round the middle, so a ring is left
      puff.userData = { way: new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), Math.sin(a) * Math.sqrt(1 - y * y), y), born: random() * 5, reach: 0.4 + random() * 0.25, turn: random() * 6 };
      shed.add(puff);
    }
    // the white dwarf: only about as big as the Earth, so far too big here. A seething blue-white surface, its light as a crown of
    // streamers that flicker, and round it knots of gas with tails blown outwards by its wind (an artist's picture)
    const dwarf = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 128, 96),
      new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 } }, vertexShader: "varying vec3 vLocal, vN, vV; void main() { vLocal = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }", fragmentShader: `uniform float uTime; varying vec3 vLocal, vN, vV; ${NOISE_GLSL}
        void main() {
          vec3 p = normalize(vLocal);
          vec3 q = p + (vec3(fbm(p * 3.0 + uTime * 0.1), fbm(p * 3.0 + 7.0), fbm(p * 3.0 + 13.0 - uTime * 0.1)) - 0.5) * 0.7;
          float n = fbm(q * 7.0 + uTime * 0.16);
          float cells = 1.0 - abs(noise(q * 26.0 + uTime * 0.7) - 0.5) * 2.0;
          float heat = n * 1.25 + pow(cells, 4.0) * 0.45 - 0.15;
          float mu = abs(dot(normalize(vN), normalize(vV)));
          vec3 col = mix(vec3(0.05, 0.16, 0.7), vec3(0.25, 0.6, 1.0), smoothstep(0.25, 0.6, heat));
          col = mix(col, vec3(0.95, 0.99, 1.0), smoothstep(0.6, 0.95, heat));
          gl_FragColor = vec4(col * (0.55 + 0.6 * mu) + vec3(0.35, 0.65, 1.0) * pow(1.0 - mu, 2.2) * 1.5, 1.0);
        }` })
    );
    const crown = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.2),
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: "varying vec2 vAt; void main() { vAt = position.xy / 0.1; float s = length(modelMatrix[0].xyz); vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy * s; gl_Position = projectionMatrix * mv; }",
        fragmentShader: `uniform float uTime; varying vec2 vAt; ${NOISE_GLSL}
          void main() {
            float r = length(vAt) / 0.18; // 1 at the rim of the star
            if (r > 5.5) discard;
            vec2 d = normalize(vAt + 1e-5);
            float rays = fbm(vec3(d * 5.0, r * 0.7 - uTime * 0.35));
            float fine = noise(vec3(d * 22.0, r * 1.4 - uTime * 0.8));
            float halo = exp(-(r - 1.0) * 2.6) * step(0.9, r);
            float streak = pow(rays * 1.5, 4.0) * (0.5 + fine) * exp(-(r - 1.0) * 0.75) * smoothstep(0.9, 1.25, r);
            float cross = exp(-abs(vAt.x) * 90.0) * exp(-abs(vAt.y) * 3.4) + exp(-abs(vAt.y) * 90.0) * exp(-abs(vAt.x) * 3.4);
            vec3 col = vec3(0.45, 0.7, 1.0) * halo * 0.9 + vec3(0.25, 0.45, 1.0) * streak * 0.55 + vec3(0.7, 0.85, 1.0) * cross * 0.35 * smoothstep(1.0, 1.6, r);
            gl_FragColor = vec4(col * (1.0 - smoothstep(3.5, 5.5, r)), 1.0);
          }`,
      })
    );
    dwarf.add(crown);
    const spot = document.createElement("canvas");
    spot.width = spot.height = 64;
    const g = spot.getContext("2d");
    const soft = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    soft.addColorStop(0, "rgba(255,255,255,1)");
    soft.addColorStop(0.4, "rgba(255,255,255,0.5)");
    soft.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = soft;
    g.fillRect(0, 0, 64, 64);
    const knots = IS_MOBILE ? 260 : 600, TAIL = 9;
    const at = new Float32Array(knots * TAIL * 3), tone = new Float32Array(knots * TAIL * 3);
    const shade = new THREE.Color();
    for (let i = 0; i < knots; i++) {
      const way = new THREE.Vector3().randomDirection();
      way.z *= 0.55;
      const far = 0.17 + random() * 0.33;
      shade.setHSL(random() < 0.65 ? 0.02 + random() * 0.09 : 0.45 + random() * 0.1, 0.95, 0.55);
      for (let j = 0; j < TAIL; j++) {
        at.set(way.clone().multiplyScalar(far * (1 + j * 0.022)).toArray(), (i * TAIL + j) * 3);
        const light = (1 - j / TAIL) ** 1.6 * (j ? 0.35 : 0.9);
        tone.set([shade.r * light, shade.g * light, shade.b * light], (i * TAIL + j) * 3);
      }
    }
    const clumps = new THREE.BufferGeometry();
    clumps.setAttribute("position", new THREE.BufferAttribute(at, 3));
    clumps.setAttribute("color", new THREE.BufferAttribute(tone, 3));
    const gas = new THREE.Points(clumps, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(spot), size: size * 0.008, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    gas.visible = false;
    tilt.add(gas);
    tilt.add(giant, shed, dwarf);
    const words = ({ de: ["▶ Zum Weißen Zwerg", "◀ Zurück zum Nebel"], ja: ["▶ 白色矮星へ", "◀ 星雲に戻る"], bg: ["▶ Към бялото джудже", "◀ Обратно към мъглявината"] })[lang] ?? ["▶ To the white dwarf", "◀ Back to the nebula"];
    let nearest = 0;
    const button = toggleButton(group, words[0], words[1], (going) => {
      if (!going) {
        controls.minDistance = nearest;
        return flyToView({ position: eye.clone(), target: point.clone() }, 3500);
      }
      group.userData.film = -99;
      nearest = controls.minDistance;
      controls.minDistance = size * 0.05;
      flyToView({ position: point.clone().lerp(eye, (size * (camera.aspect < 0.9 ? 0.13 : 0.095)) / point.distanceTo(eye)), target: point.clone() }, 6500);
    });
    group.userData = { cloud, tilt, giant, shed, dwarf, crown, gas, star, button, on: null, off: null, film: null, near: size * 0.01 };
    group.userData.stage = (id) => {
      setToggle(group, id === "ringnebcore");
    };
    return group;
  },
  step(model, t, now) {
    const { cloud, giant, shed, dwarf, star } = model.userData;
    const data = model.userData;
    cloud.material.uniforms.uTime.value = giant.material.uniforms.uTime.value = dwarf.material.uniforms.uTime.value = now;
    data.film ??= now + 1;
    const f = REDUCED_MOTION ? 99 : now - data.film;
    const left = THREE.MathUtils.smoothstep(f, 5, 9); // the envelope is gone
    giant.visible = f < 9;
    giant.scale.setScalar((0.1 + 0.16 * THREE.MathUtils.smoothstep(f, 0, 3.5)) * (1 + 0.07 * Math.sin(f * 4)) * (1 - left * 0.93));
    for (const puff of shed.children) {
      const { way, born, reach, turn } = puff.userData;
      const a = f - 2.5 - born;
      puff.visible = a > 0 && a < 8;
      if (!puff.visible) continue;
      const k = a / 8;
      puff.position.copy(way).multiplyScalar(0.18 + reach * (1 - (1 - k) ** 2));
      puff.scale.setScalar(0.12 + 0.22 * k);
      puff.material.rotation = turn;
      puff.material.color.setHSL(0.03 + 0.1 * k, 0.9, 0.5);
      puff.material.opacity = 0.2 * Math.min(1, a) * (1 - THREE.MathUtils.smoothstep(k, 0.55, 1));
    }
    // the gas left round the star begins to glow in its light and goes on growing into the ring
    const lit = THREE.MathUtils.smoothstep(f, 7.5, 13);
    const close = data.on !== null && data.off === null;
    cloud.material.uniforms.uOn.value = lit * (close ? 0.55 : 1);
    cloud.scale.setScalar(0.45 + 0.55 * THREE.MathUtils.smoothstep(f, 7.5, 15));
    star.visible = f > 7 && !close;
    dwarf.visible = f > 7;
    data.crown.material.uniforms.uTime.value = now;
    data.gas.visible = close;
    setEye(cloud);
  },
};

// New Horizons as a model: a flat triangular body wrapped in gold-coloured insulating blankets (crinkled, quilted in panels, the seams
// taped), its big white dish on top with the small reflector held over it on three struts, the dark finned power source (the RTG) on a
// frame off one corner, and on the sides the cameras and smaller parts. The shapes follow NASA's pictures of the probe, simplified; the
// sizes among the parts are roughly right (the body a little longer than the dish is wide), the whole is far too big in the scene.
function newHorizonsModel() {
  const { env, alu, white, dark } = probeMaterials();
  const random = mulberry(2006);
  const canvasTexture = (w, h, draw, colour = true) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  // the blanket: gold foil quilted in panels, each panel crinkled in its own direction; the seams a little darker, with tape over them
  const panels = [];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) panels.push({ x: x * 128, y: y * 128, a: random() * Math.PI });
  const quilt = (g, w, h, look) => {
    for (const p of panels) {
      g.save();
      g.beginPath();
      g.rect(p.x + 2, p.y + 2, 124, 124);
      g.clip();
      g.fillStyle = look.base;
      g.fillRect(p.x, p.y, 128, 128);
      // wrinkles: long thin creases, mostly along the panel's own direction
      for (let i = 0; i < 22; i++) {
        const cx = p.x + random() * 128, cy = p.y + random() * 128;
        const a = p.a + (random() - 0.5) * 0.8;
        const len = 20 + random() * 70;
        g.strokeStyle = look.crease(random());
        g.lineWidth = 3 + random() * 9;
        g.globalAlpha = 0.45;
        g.beginPath();
        g.moveTo(cx - Math.cos(a) * len / 2, cy - Math.sin(a) * len / 2);
        g.quadraticCurveTo(cx + (random() - 0.5) * 20, cy + (random() - 0.5) * 20, cx + Math.cos(a) * len / 2, cy + Math.sin(a) * len / 2);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.restore();
    }
    // the seams and the tape over them
    g.fillStyle = look.seam;
    for (let k = 0; k <= 4; k++) {
      g.fillRect(k * 128 - 3, 0, 6, h);
      g.fillRect(0, k * 128 - 3, w, 6);
    }
  };
  const foilMap = canvasTexture(512, 512, (g, w, h) =>
    quilt(g, w, h, {
      base: "#c99a3c",
      crease: (r) => `hsl(${36 + r * 8}, ${60 + r * 25}%, ${42 + r * 40}%)`,
      seam: "#8a6422",
    })
  );
  const foilBump = canvasTexture(
    512,
    512,
    (g, w, h) => quilt(g, w, h, { base: "#808080", crease: (r) => `rgb(${(r * 255) | 0}, ${(r * 255) | 0}, ${(r * 255) | 0})`, seam: "#b0b0b0" }),
    false
  );
  const foil = new THREE.MeshStandardMaterial({
    map: foilMap,
    bumpMap: foilBump,
    bumpScale: 1.2,
    color: 0xffffff,
    metalness: 0.85,
    roughness: 0.26,
    envMap: env,
    envMapIntensity: 1.9,
    emissive: 0x1e1405, // a faint light of its own, so the side away from the Sun is not pure black
  });
  // the dish: white paint, a little uneven, its panels faintly marked
  const dishMap = canvasTexture(512, 64, (g, w, h) => {
    g.fillStyle = "#efeee8";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(${random() < 0.5 ? "255,255,255" : "120,118,110"}, ${random() * 0.08})`;
      g.fillRect(random() * w, random() * h, 2 + random() * 8, 1 + random() * 3);
    }
    g.fillStyle = "rgba(90, 90, 85, 0.25)";
    for (let k = 0; k < 16; k++) g.fillRect((k / 16) * w, 0, 1, h); // the seams between the panels of the dish
  });
  const paint = new THREE.MeshStandardMaterial({ map: dishMap, color: 0xffffff, metalness: 0, roughness: 0.62, envMap: env, envMapIntensity: 0.5, side: THREE.DoubleSide });
  // the power source: dark grey metal, a dull sheen
  const rtgMetal = new THREE.MeshStandardMaterial({ color: 0x3b3d42, metalness: 0.75, roughness: 0.42, envMap: env, envMapIntensity: 1.1 });
  const blackBlanket = new THREE.MeshStandardMaterial({ color: 0x141416, metalness: 0.2, roughness: 0.75, bumpMap: foilBump, bumpScale: 1.5, envMap: env, envMapIntensity: 0.4 });

  const probe = new THREE.Group();
  // the body: a flat triangle with rounded corners, the dish on its upper face (y up)
  const tri = new THREE.Shape();
  const corners = [0, 1, 2].map((k) => {
    const a = Math.PI / 2 + (k * Math.PI * 2) / 3;
    return new THREE.Vector2(Math.cos(a) * 1.25, Math.sin(a) * 1.25); // the body longer than the dish is wide
  });
  corners.forEach((c, k) => {
    const prev = corners[(k + 2) % 3], next = corners[(k + 1) % 3];
    const a = c.clone().lerp(prev, 0.12), b = c.clone().lerp(next, 0.12);
    if (k === 0) tri.moveTo(a.x, a.y);
    else tri.lineTo(a.x, a.y);
    tri.quadraticCurveTo(c.x, c.y, b.x, b.y);
  });
  tri.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.62, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 6 });
  bodyGeo.rotateX(-Math.PI / 2);
  bodyGeo.translate(0, -0.31, 0);
  const top = 0.35; // the upper face of the body, where the dish sits
  // the extruded faces get their texture in units of the shape: scaled, so the panels are about a quarter of a side wide
  const uv = bodyGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.65, uv.getY(i) * 0.65);
  const body = new THREE.Mesh(bodyGeo, foil);
  // a dark radiator patch on one side
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.4), blackBlanket);
  const mid = corners[1].clone().lerp(corners[2], 0.5);
  patch.position.set(mid.x * 1.04, 0, -mid.y * 1.04);
  patch.lookAt(mid.x * 3, 0, -mid.y * 3);
  // the dish: a shallow bowl, its rim, the small reflector over it on three thin struts
  const profile = [];
  for (let i = 0; i <= 24; i++) {
    const r = (i / 24) * 1.0;
    profile.push(new THREE.Vector2(r, 0.24 * r * r));
  }
  const dish = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), paint);
  dish.position.y = top;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.018, 8, 64), paint);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = top + 0.24;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.08, 24), alu);
  hub.position.y = top;
  const sub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.05, 24), white);
  sub.position.y = top + 0.62;
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.3, 16), white);
  feed.position.y = top + 0.14;
  probe.add(body, patch, dish, rim, hub, sub, feed);
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI * 2) / 3 + 0.3;
    const foot = new THREE.Vector3(Math.cos(a) * 0.78, top + 0.15, Math.sin(a) * 0.78);
    const head = new THREE.Vector3(Math.cos(a) * 0.12, top + 0.6, Math.sin(a) * 0.12);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, foot.distanceTo(head), 6), alu);
    strut.position.copy(foot).lerp(head, 0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), head.clone().sub(foot).normalize());
    probe.add(strut);
  }
  // the RTG off one corner, on a frame of tubes: a dark cylinder with eight long fins and lighter end caps
  const corner = new THREE.Vector3(corners[0].x, 0, -corners[0].y);
  const out = corner.clone().normalize();
  const rtg = new THREE.Group();
  rtg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.95, 20), rtgMetal));
  for (let k = 0; k < 8; k++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.88, 0.16), rtgMetal);
    const a = (k * Math.PI * 2) / 8;
    fin.position.set(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17);
    fin.rotation.y = -a;
    rtg.add(fin);
  }
  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 20), alu);
    cap.position.y = s * 0.49;
    rtg.add(cap);
  }
  rtg.position.copy(out).multiplyScalar(1.85);
  rtg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out);
  probe.add(rtg);
  for (const [dy, side] of [[0.12, 0.25], [-0.12, -0.25], [0.12, -0.25]]) {
    const from = corner.clone().multiplyScalar(0.95).add(new THREE.Vector3(0, dy, 0)).addScaledVector(new THREE.Vector3(-out.z, 0, out.x), side * 0.5);
    const to = out.clone().multiplyScalar(1.4);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, from.distanceTo(to), 6), alu);
    tube.position.copy(from).lerp(to, 0.5);
    tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    probe.add(tube);
  }
  // on the sides: a long camera tube with a black opening, a box camera, star trackers, a few thruster nozzles
  const sideA = corners[2].clone().lerp(corners[0], 0.5);
  const camera1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.32, 20), foil);
  camera1.rotation.z = Math.PI / 2;
  camera1.position.set(sideA.x * 1.15, 0.02, -sideA.y * 1.15);
  camera1.lookAt(sideA.x * 3, 0.02, -sideA.y * 3);
  camera1.rotateX(Math.PI / 2);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.075, 20), dark);
  lens.position.set(sideA.x * 1.15 + (sideA.x / sideA.length()) * 0.165, 0.02, -sideA.y * 1.15 - (sideA.y / sideA.length()) * 0.165);
  lens.lookAt(sideA.x * 3, 0.02, -sideA.y * 3);
  const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.18), blackBlanket);
  box2.position.set(sideA.x * 0.7 + 0.25, -0.05, -sideA.y * 0.7 + 0.15);
  probe.add(camera1, lens, box2);
  for (let k = 0; k < 4; k++) {
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 10, 1, true), alu);
    const c = corners[(k % 2) + 1];
    nozzle.position.set(c.x * 0.95, k < 2 ? -0.36 : 0.36, -c.y * 0.95);
    if (k < 2) nozzle.rotation.x = Math.PI;
    probe.add(nozzle);
  }
  return probe;
}

// ---- Pluto's heart (the discovery "pluto-heart", "view:pluto")
// Our own Pluto at its place on the map, with its real map (textures/pluto.jpg, where the bright heart lies at the edge of the map), turned so
// the heart faces the camera; a thin bluish haze at its edge (its thin atmosphere, NASA; the colour drawn freely); New Horizons flies past
// every 30 seconds (14 July 2015, NASA). The probe is a simple model and far too big. The caption says so.
EXHIBITS.pluto = {
  note: "plutoHeartNote",
  hideSolar: true,
  label: () => "Pluto",
  place() {
    const f = planetFrame("Pluto");
    const R = f.r * 1.02;
    // the Sun from the side and a little from the front: the heart in daylight, the night side round the edge, the relief in low light
    const eye = f.at.clone().addScaledVector(f.out, -1.7 * R).addScaledVector(f.side, 2.1 * R).addScaledVector(f.up, 0.35 * R);
    this.at = { ...f, R };
    return { point: f.at, eye };
  },
  build(point, eye) {
    const { at, R, sun, side, up, out } = this.at;
    const group = new THREE.Group();
    // the real map, 8192 pixels wide on a computer (sharp up close), 4096 on a phone
    const pluto = moonSurface({ map: IS_MOBILE ? "textures/pluto.jpg" : "textures/pluto_8k.jpg", tint: 0xf0dcc8, sun });
    pluto.material.uniforms.uRelief.value = 0; // the map has the light and shade of the real pictures; no made-up bumps
    pluto.material.uniforms.uSat.value = 1.3; // reddish (NASA), a little stronger than the pale map
    pluto.material.uniforms.uTone.value.set(1.7, 1.75); // more contrast: the bright heart stands out from the darker land round it
    pluto.position.copy(at);
    pluto.scale.setScalar(R);
    // the heart lies at the edge of the map (u = 0) a little north of the equator: turn it towards the camera
    const toEye = eye.clone().sub(at).normalize();
    const lat = 0.25;
    const heartLocal = new THREE.Vector3(-Math.cos(lat) * Math.cos(-Math.PI), Math.sin(lat), Math.cos(lat) * Math.sin(-Math.PI));
    const flat = (v) => Math.atan2(v.z, v.x);
    pluto.rotation.y = flat(heartLocal) - flat(toEye) - 0.2;
    pluto.userData.base = pluto.rotation.y;
    const halo = atmosphereHalo(0x9cc4ff, 0.6);
    halo.position.copy(at);
    halo.scale.setScalar(R * 1.04);
    halo.material.uniforms.uSun.value.copy(sun);
    // New Horizons (newHorizonsModel)
    const probe = newHorizonsModel();
    probe.scale.setScalar(R * 0.06);
    const light = new THREE.DirectionalLight(0xfff4e0, 2.5);
    light.position.copy(sun);
    light.target = probe;
    const probeLabel = labelSprite("New Horizons");
    probeLabel.center.set(0.5, -1.4);
    group.add(pluto, halo, probe, light);
    // the path of the probe across the picture: from left to right, a little in front of Pluto, over its upper half
    const front = eye.clone().sub(at).normalize();
    const right = at.clone().sub(eye).cross(up).normalize();
    // for the story: the plain of nitrogen ice lit up, with the cells in which the ice slowly turns over (cells drawn freely) ...
    const middle = new THREE.Vector3(-Math.cos(0.35) * Math.cos(-Math.PI + 0.05), Math.sin(0.35), Math.cos(0.35) * Math.sin(-Math.PI + 0.05));
    const ice = new THREE.Mesh(
      new THREE.SphereGeometry(1.006, 160, 120),
      new THREE.ShaderMaterial({
        uniforms: { uMiddle: { value: middle }, uTime: { value: 0 }, uOn: { value: 0 } },
        vertexShader: LOCAL_VERTEX,
        fragmentShader: `uniform vec3 uMiddle; uniform float uTime; uniform float uOn; varying vec3 vLocal; ${NOISE_GLSL}
          void main() {
            vec3 s = normalize(vLocal);
            float d = distance(s, uMiddle) + (noise(s * 7.0) - 0.5) * 0.12;
            if (d > 0.34) discard;
            vec3 p = s * 17.0 + (vec3(noise(s * 9.0), noise(s * 9.0 + 4.0), noise(s * 9.0 + 8.0)) - 0.5) * 1.2;
            vec3 cell = floor(p), f = fract(p);
            float first = 9.0, second = 9.0;
            for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
              vec3 g = vec3(float(x), float(y), float(z));
              vec3 o = vec3(hash(cell + g), hash(cell + g + 17.0), hash(cell + g + 31.0));
              float r = length(g + o - f);
              if (r < first) { second = first; first = r; } else if (r < second) second = r;
            }
            float edge = 1.0 - smoothstep(0.02, 0.12, second - first);
            float rise = pow(0.5 + 0.5 * sin(first * 11.0 - uTime * 1.6), 4.0);
            float border = exp(-pow((d - 0.325) / 0.008, 2.0));
            vec3 col = vec3(0.35, 0.7, 1.0) * (edge * 0.75 + rise * 0.22) + vec3(0.75, 0.9, 1.0) * border;
            gl_FragColor = vec4(col * uOn * (1.0 - smoothstep(0.31, 0.34, d) * (1.0 - border)), 1.0);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    pluto.add(ice);
    // ... and the thin air seen against the Sun: blue haze in many layers (New Horizons saw such layers)
    const haze = new THREE.Mesh(
      new THREE.SphereGeometry(1.14, 128, 96),
      new THREE.ShaderMaterial({
        uniforms: { uOn: { value: 0 }, uSun: { value: sun.clone() }, uCentre: { value: at.clone() }, uR: { value: R } },
        vertexShader: "varying vec3 vWorld; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
        fragmentShader: `uniform float uOn; uniform vec3 uSun, uCentre; uniform float uR; varying vec3 vWorld;
          void main() {
            vec3 dir = normalize(vWorld - cameraPosition);
            vec3 to = uCentre - cameraPosition;
            vec3 close = cameraPosition + dir * dot(to, dir) - uCentre;
            float h = (length(close) / uR - 1.0) / 0.12;     // how high over the ground the line of sight passes
            if (h < 0.0 || h > 1.0) discard;
            float layers = 0.5 + 0.5 * sin(h * 52.0) * (1.0 - h * 0.5);
            float back = 0.35 + 0.65 * pow(max(dot(dir, normalize(uSun - uCentre)), 0.0), 2.0);
            gl_FragColor = vec4(vec3(0.3, 0.55, 1.0) * pow(1.0 - h, 2.2) * (0.5 + 0.7 * layers) * back * uOn * 1.5, 1.0);
          }`,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    haze.position.copy(at);
    haze.scale.setScalar(R);
    group.add(haze);
    const names = ({ de: ["Stickstoffeis, das sich langsam umwälzt", "Berge aus Wassereis, 2 bis 3 km", "Dunstschichten"], ja: ["ゆっくり対流する窒素の氷", "水の氷の山（2〜3km）", "もやの層"], bg: ["Азотен лед, който бавно се преобръща", "Планини от воден лед, 2–3 km", "Слоеве мараня"] })[lang] ?? ["Nitrogen ice, slowly turning over", "Mountains of water ice, 2 to 3 km", "Layers of haze"];
    const [iceMark, hillMark, airMark] = names.map(labelSprite);
    iceMark.center.set(0.5, -1.2);
    hillMark.center.set(0.5, 2.2);
    airMark.center.set(0.5, -0.4);
    group.userData = { eye: eye.clone(), pluto, probe, probeLabel, at, R, up, front, right, ice, haze, middle, iceMark, hillMark, airMark, want: "pluto", iceOn: 0, airOn: 0, extraMarks: [probeLabel, iceMark, hillMark, airMark] };
    group.userData.stage = (id) => {
      if (id === group.userData.want) return;
      group.userData.want = id;
      group.userData.orbit = group.userData.home = null;
      const toEye = eye.clone().sub(at).normalize();
      if (id === "plutoice") flyToView({ position: at.clone().addScaledVector(toEye, 2.4 * R), target: at.clone().addScaledVector(up, 0.1 * R), around: at }, 3500);
      else if (id === "plutoair") {
        // from behind, towards the Sun: the night side, and the air shining all round it
        const from = sun.clone().sub(at).normalize().negate().addScaledVector(side, 0.35).addScaledVector(up, 0.1).normalize();
        flyToView({ position: at.clone().addScaledVector(from, 3.3 * R), target: at.clone(), around: at }, 5000);
        // after a look at the night side the camera goes on round Pluto, the same way, until it stands before the heart again
        group.userData.orbit = { wait: performance.now() + 8000, start: null, turn: Math.sign(new THREE.Vector3().crossVectors(eye.clone().sub(at), from).y) || 1 };
      } else flyToView({ position: eye.clone(), target: point.clone(), around: at }, 3000);
    };
    group.userData.near = R * 0.05; // Pluto is tiny on the map: the usual near plane would cut it open
    return group;
  },
  step(model, t, now) {
    const { pluto, probe, probeLabel, at, R, up, front, right } = model.userData;
    pluto.rotation.y = pluto.userData.base + (REDUCED_MOTION ? 0 : 0.15 * Math.sin(now * 0.08)); // turns a little to and fro, the heart stays in view
    const data = model.userData;
    const { ice, haze, middle, iceMark, hillMark, airMark } = data;
    const orbit = data.orbit;
    if (orbit && performance.now() > orbit.wait) {
      if (!orbit.start) {
        flight = null;
        const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(at));
        const to = new THREE.Spherical().setFromVector3(data.eye.clone().sub(at));
        let angle = (to.theta - from.theta) * orbit.turn;
        angle = ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        Object.assign(orbit, { start: performance.now(), from, to, angle: angle * orbit.turn, target: controls.target.clone() });
      }
      const k = REDUCED_MOTION ? 1 : THREE.MathUtils.smootherstep((performance.now() - orbit.start) / 9000, 0, 1);
      const { from, to, angle, target } = orbit;
      camera.position.setFromSphericalCoords(THREE.MathUtils.lerp(from.radius, to.radius, k), THREE.MathUtils.lerp(from.phi, to.phi, k), from.theta + angle * k).add(at);
      controls.target.copy(target).lerp(at, k);
      camera.lookAt(controls.target);
      if (k >= 1) {
        data.orbit = null;
        data.home = true; // back at the heart: the air fades to its usual faint glow, the probe may pass again
      }
    }
    data.iceOn += ((data.want === "plutoice" ? 1 : 0) - data.iceOn) * 0.03;
    data.airOn += ((data.want === "plutoair" && !data.home ? 1 : 0.12) - data.airOn) * 0.03;
    ice.material.uniforms.uOn.value = data.iceOn;
    ice.material.uniforms.uTime.value = now;
    ice.visible = data.iceOn > 0.01;
    haze.material.uniforms.uOn.value = data.airOn;
    iceMark.visible = hillMark.visible = data.iceOn > 0.6;
    airMark.visible = data.airOn > 0.6;
    pluto.updateMatrixWorld();
    iceMark.position.copy(middle).multiplyScalar(1.2).applyMatrix4(pluto.matrixWorld);
    // the mountains stand along the western edge of the plain
    hillMark.position.copy(middle).add(new THREE.Vector3(0, -0.2, -0.24)).normalize().multiplyScalar(1.2).applyMatrix4(pluto.matrixWorld);
    airMark.position.copy(at).addScaledVector(up, R * 1.12);
    const f = REDUCED_MOTION ? 99 : (t + 20) % 30;
    const pass = f < 9 && data.want === "pluto" ? f / 9 : -1;
    probe.visible = probeLabel.visible = pass >= 0;
    if (pass >= 0) {
      probe.position.copy(at).addScaledVector(right, R * (-1.25 + 2.5 * pass)).addScaledVector(front, R * 1.1).addScaledVector(up, R * (0.5 - 0.15 * pass));
      probe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), at.clone().sub(probe.position).normalize().negate());
      probeLabel.position.copy(probe.position);
    }
  },
};
// (end of the exhibits)

// Sagittarius A*, the black hole at the centre of the Milky Way. Its place in the sky from SIMBAD (ICRS, J2000: RA 17h 45m 40.036s, Dec
// -29 deg 00 min 28.17 s; galactic l = 359.944, b = -0.046 deg, 0.07 deg from the origin of the galactic coordinates, so it lies in the middle
// of the bright centre of the Milky Way photo, among the dark clouds of dust), its distance about 27,000 light years (ESO, eso2208). The view
// "view:sgrA" (a discovery and the learning step bhCenter): the camera on the Earth turns towards it, an artist's 3D picture of the black
// hole with its disc of gas (blackHoleModel) and its name mark the spot, the constellation Sagittarius is drawn around it for orientation, and the caption says why it cannot be seen with the eyes (ESO,
// eso0846: dust blocks the visible light of the centre of the Milky Way). Then the picture is slowly pulled in (pullPass) and the view
// narrows a little, as if it drew us in; the caption says that this is only a picture effect. Any other view or flight ends it softly.
const SGR_A = { ra: (17 + 45 / 60 + 40.036 / 3600) * 15, dec: -(29 + 28.17 / 3600), ly: 27000 };
const SGR_FOV = 46; // the view narrows to this (from 60) while it pulls
let sgrA = null; // { start, marks, point } while it is shown
// Sagittarius A* as a place of the planner, so that a trip can go there from the Earth (at the speed of light about 27,000 years). A star
// of its own in the data of a trip (x, y, z in light years, like the stars of the NASA list), without planets; its system is the 3D
// picture of the black hole (blackHoleSystem). Only in the explanation mode.
const SGR_STAR = (() => {
  const ra = SGR_A.ra * DEG;
  const dec = SGR_A.dec * DEG;
  return {
    hostname: "Sagittarius A*",
    blackHole: true,
    ra: SGR_A.ra,
    dec: SGR_A.dec,
    x: SGR_A.ly * Math.cos(dec) * Math.cos(ra),
    y: SGR_A.ly * Math.cos(dec) * Math.sin(ra),
    z: SGR_A.ly * Math.sin(dec),
    dist_ly: SGR_A.ly,
    planets: [],
    st_rad: 1,
    color: 0xffb070,
  };
})();
// The system of the black hole on the map: no star and no planets, the 3D picture (0.6 map units wide on each side of the core) instead.
function blackHoleSystem(star) {
  const system = makeSystem({ starName: star.hostname, starColor: star.color, starRadius: 0, planets: [], viewDistance: 1.6 });
  system.group.children[0].removeFromParent(); // no name written across the black hole
  const at = toMapPosition(star, new THREE.Vector3());
  const hole = blackHoleModel(new THREE.Vector3(), at.clone().negate(), 0.1); // tilted towards the Earth side, where a trip comes from
  system.group.add(hole);
  system.hole = hole;
  system.star = star;
  return system;
}
// the gas of a picture of the black hole turns, and its thin ring faces the camera
function animateHole(hole, now, grow = 1) {
  const { disk, halo, size, dust, mist, infall } = hole.userData;
  disk.material.uniforms.uTime.value = now % 1000;
  dust.material.uniforms.uTime.value = now % 1000;
  if (mist.visible) {
    mist.material.uniforms.uTime.value = now % 1000;
    mist.updateMatrixWorld();
    mist.worldToLocal(mist.material.uniforms.uEye.value.copy(camera.position)); // the camera in the space of the fog, where the rays start
  }
  infall.material.uniforms.uTime.value = now % 1000;
  infall.material.uniforms.uScale.value = size * grow * (hole.parent?.scale.x ?? 1);
  infall.material.uniforms.uPx.value = renderer.domElement.height / 2;
  hole.updateMatrixWorld();
  const world = new THREE.Quaternion();
  hole.getWorldQuaternion(world);
  halo.quaternion.copy(world.invert().multiply(camera.quaternion));
  hole.scale.setScalar(size * grow);
}
let sgrPull = 0;
function showSgrA() {
  if (sgrA) return; // already shown (the next stage of the same story): the pull goes on
  hideSgrA(true);
  const dir = skyDirection(SGR_A);
  const ra = SGR_A.ra * DEG;
  const dec = SGR_A.dec * DEG;
  const point = toMapPosition({ x: SGR_A.ly * Math.cos(dec) * Math.cos(ra), y: SGR_A.ly * Math.cos(dec) * Math.sin(ra), z: SGR_A.ly * Math.sin(dec) }, new THREE.Vector3());
  if (!realScale && sky?.views("Sgr")) {
    sky.focus("Sgr");
    learnFigure = true;
  }
  const eye = skyEye(point);
  const label = labelSprite(`Sagittarius A* · ${fmt(SGR_A.ly, 0)} ${UI[lang].lightYears}`);
  label.position.copy(point);
  label.center.set(0.5, -4.2); // above the disc, not across it
  const hole = blackHoleModel(point, eye); // marks the spot
  startFadeIn(hole);
  scene.add(hole, label);
  sgrA = { start: performance.now() / 1000 + 2.6, marks: [hole, label], point, hole };
  flyToView({ position: eye, target: point });
  showPictureNote(TRAVEL_UI[lang].sgrA);
  track("sgr-a-view");
  extras?.show("sgrA");
}
// The black hole drawn at its place, an artist's picture in 3D (our own, made in the browser): a black core, a thin bright ring right round
// it, and a wide disc of gas that turns round it, faster inside than outside, bright and bluish white inside, warm and brown at the edge.
// The jet of many such pictures is left out: it is not clear for Sagittarius A*. Far too big: in the sky the real one is as small as a
// doughnut on the Moon (ESO, eso2208), and the caption says so. eye: where the camera will stand; the picture is made about 14 degrees wide
// from there and tilted, so the disc is seen at a slant.
const DISK_FRAGMENT = `
  uniform float uTime;
  varying vec3 vPos;
  ${NOISE_GLSL}
  void main() {
    float r = length(vPos.xy);
    float a = atan(vPos.y, vPos.x);
    float t = clamp((r - 1.6) / 4.4, 0.0, 1.0); // 0 at the inner edge, 1 at the outer
    float ang = a - uTime * 0.2 / (0.4 + r * r * 0.12); // the inner gas goes round faster (slowly, it is a calm picture); all parts turn the same way
    vec3 q = vec3(cos(ang) * r, sin(ang) * r, r * 1.3);
    float n = fbm(q * 0.9);
    float bands = 0.5 + 0.5 * sin(r * 8.0 + n * 7.0);
    float gas = smoothstep(0.2, 0.85, n * 0.95 + bands * 0.22); // more cloud than rings
    vec3 col = mix(vec3(0.95, 0.97, 1.0), vec3(0.62, 0.72, 0.88), smoothstep(0.0, 0.45, t));
    col = mix(col, vec3(0.8, 0.5, 0.28), smoothstep(0.28, 0.8, t));
    float alpha = (0.35 + 0.65 * gas) * smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.75, 1.0, t));
    vec3 lit = col * mix(1.5, 0.65, t) * (0.45 + 0.55 * gas);
    gl_FragColor = vec4(pow(lit, vec3(2.2)), alpha);
    #include <colorspace_fragment>
  }`;
// Dust round the disc of the picture of the black hole: a wide, dark, cloudy ring of dust outside the bright gas, turning slowly.
const DUST_FRAGMENT = `
  uniform float uTime;
  varying vec3 vPos;
  ${NOISE_GLSL}
  void main() {
    float r = length(vPos.xy);
    float a = atan(vPos.y, vPos.x) - uTime * 0.08 / (0.5 + r * 0.25);
    vec3 q = vec3(cos(a) * r * 0.7, sin(a) * r * 0.7, r * 0.5);
    float n = fbm(q + 4.0);
    float t = clamp((r - 4.5) / 6.5, 0.0, 1.0);
    float cloud = smoothstep(0.35, 0.8, n) * smoothstep(0.0, 0.25, t) * (1.0 - smoothstep(0.6, 1.0, t));
    vec3 col = mix(vec3(0.55, 0.32, 0.18), vec3(0.3, 0.22, 0.2), t);
    gl_FragColor = vec4(pow(col, vec3(2.2)), cloud * 0.6);
    #include <colorspace_fragment>
  }`;
// Grains of dust and gas that fall in: each goes round on a spiral from the outer edge of the dust to the core, faster and faster, glows
// brighter as it comes in and is gone at the core; then it starts again outside. Worked out on the graphics card from the time.
const INFALL_VERTEX = `
  uniform float uTime;
  uniform float uScale;
  uniform float uPx;
  attribute vec4 aSeed; // phase of the life, angle, height, speed
  attribute float aSize; // three sizes: 1, 0.6, 0.35
  varying float vLife;
  void main() {
    float life = fract(aSeed.x + uTime * aSeed.w);
    float r = mix(10.0, 1.3, pow(life, 0.6));
    float ang = aSeed.y + 9.0 * (1.0 / r - 0.1) * 6.0; // the angle grows faster towards the middle: a spiral
    vec3 p = vec3(cos(ang) * r, sin(ang) * r, aSeed.z * r * 0.06);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(uPx * 0.07 * aSize * uScale * projectionMatrix[1][1] / -mv.z, 1.0, 5.0);
    vLife = life;
  }`;
const INFALL_FRAGMENT = `
  varying float vLife;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = dot(c, c);
    if (d > 0.25) discard;
    vec3 col = mix(vec3(0.75, 0.45, 0.25), vec3(1.0, 0.95, 0.85), smoothstep(0.4, 1.0, vLife));
    float alpha = smoothstep(0.0, 0.1, vLife) * (1.0 - smoothstep(0.92, 1.0, vLife)) * (1.0 - d * 4.0);
    gl_FragColor = vec4(pow(col, vec3(2.2)) * (0.6 + 1.2 * vLife), alpha);
    #include <colorspace_fragment>
  }`;
// The fog round the black hole as a real volume: for each point of the screen a ray goes through a flat box round the disc, and on the
// way the density of the fog is summed up from 3D noise (raymarching). The fog lies in arms that wind in towards the middle (a spiral, the
// same way round as the gas), is thin near the middle and thicker further out, deep red, orange and yellow, brighter near the middle,
// with gaps and streaks. Lit from inside only by its own glow (no shadows). It turns very slowly. Costly: fewer steps on a phone.
const FOG_STEPS = IS_MOBILE ? 14 : 28;
const FOG_VOLUME_FRAGMENT = `
  uniform float uTime;
  uniform vec3 uEye;   // the camera, in the space of the box
  varying vec3 vLocal;
  ${NOISE_GLSL}
  const float R = 26.0;  // the box: R wide on each side, H high above and below the plane
  const float H = 7.0;
  float fbm3(vec3 p) {
    return 0.5 * noise(p) + 0.25 * noise(p * 2.03) + 0.125 * noise(p * 4.1);
  }
  float density(vec3 p) {
    float r = length(p.xy);
    if (r < 2.4 || r > R) return 0.0;
    float thick = 0.35 + 0.09 * r;                       // thicker further out
    float vertical = exp(-pow(p.z / thick, 2.0));
    float radial = smoothstep(2.4, 4.5, r) * (1.0 - smoothstep(17.0, R, r));
    float swirl = atan(p.y, p.x) + 2.2 * log(r) - uTime * 0.02 / (0.6 + r * 0.08);
    vec3 q = vec3(cos(swirl) * 1.3, sin(swirl) * 1.3, r * 0.13 + p.z * 0.35);
    float n = fbm3(q * 1.6 + 3.0);
    return smoothstep(0.42, 0.75, n) * vertical * radial; // clouds with gaps between them
  }
  void main() {
    vec3 ro = uEye;
    vec3 rd = normalize(vLocal - uEye);
    // where the ray is inside the box
    vec3 inv = 1.0 / rd;
    vec3 t0 = (vec3(-R, -R, -H) - ro) * inv;
    vec3 t1 = (vec3(R, R, H) - ro) * inv;
    vec3 tmin = min(t0, t1);
    vec3 tmax = max(t0, t1);
    float tNear = max(max(max(tmin.x, tmin.y), tmin.z), 0.0);
    float tFar = min(min(tmax.x, tmax.y), tmax.z);
    if (tFar <= tNear) discard;
    float dt = (tFar - tNear) / float(${FOG_STEPS});
    float t = tNear + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); // a different start per pixel: no rings
    vec3 col = vec3(0.0);
    float alpha = 0.0;
    for (int i = 0; i < ${FOG_STEPS}; i++) {
      vec3 p = ro + rd * t;
      float d = density(p);
      if (d > 0.001) {
        float r = length(p.xy);
        float k = clamp((r - 2.4) / 20.0, 0.0, 1.0);
        vec3 c = mix(vec3(1.0, 0.85, 0.45), vec3(1.0, 0.42, 0.1), smoothstep(0.0, 0.35, k));
        c = mix(c, vec3(0.5, 0.09, 0.05), smoothstep(0.3, 0.9, k));
        c *= mix(1.6, 0.55, k);
        float a = 1.0 - exp(-d * dt * 0.28);
        col += (1.0 - alpha) * a * pow(c, vec3(2.2));
        alpha += (1.0 - alpha) * a;
        if (alpha > 0.96) break;
      }
      t += dt;
    }
    gl_FragColor = vec4(col, alpha); // premultiplied, see the blending of fogVolume
  }`;
function fogVolume() {
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(52, 52, 14),
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uEye: { value: new THREE.Vector3() } },
      vertexShader: `varying vec3 vLocal; void main() { vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: FOG_VOLUME_FRAGMENT,
      side: THREE.BackSide, // the back of the box: it is drawn also when the camera is inside it
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    })
  );
  box.renderOrder = -3;
  return box;
}
function infallParticles(count) {
  const geometry = new THREE.BufferGeometry();
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    seeds[i * 4] = Math.random();
    seeds[i * 4 + 1] = Math.random() * Math.PI * 2;
    seeds[i * 4 + 2] = Math.random() * 2 - 1;
    seeds[i * 4 + 3] = (0.0015 + Math.random() * 0.0025) * 0.75; // one fall in 5 to 15 minutes
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) sizes[i] = [1, 0.6, 0.35][i % 3]; // a third of each size, the big ones as before
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uPx: { value: 400 } },
      vertexShader: INFALL_VERTEX,
      fragmentShader: INFALL_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  points.frustumCulled = false; // the positions are made in the shader, the bounds of the geometry are empty
  return points;
}
function blackHoleModel(point, eye, fixedSize = 0) {
  const group = new THREE.Group();
  const disk = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 6, 160, 24),
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: DISK_FRAGMENT,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.25, 48, 32), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  // round the core a soft black edge that fades out into the gas and the fog (instead of a bright ring); it always faces the camera
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vXY; void main() { vXY = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec2 vXY;
        void main() {
          float r = length(vXY);
          gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0 - smoothstep(1.2, 2.7, r));
        }`,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: false, // also over the gas in front of the core: otherwise the core cuts the dark edge off, and a hard bright circle shows
    })
  );
  halo.renderOrder = 1; // over the gas and the fog round the core
  const dust = new THREE.Mesh(
    new THREE.RingGeometry(4.5, 11, 160, 16),
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: DUST_FRAGMENT,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  dust.renderOrder = -1; // behind the bright gas
  // the mist as a real volume of fog (fogVolume), only at the black hole of a trip: seen from the Earth it would cover half the sky
  const mist = fogVolume();
  mist.visible = !!fixedSize;
  const infall = infallParticles(2600);
  disk.add(mist, dust, infall); // in the plane of the disc, tilted with it
  group.add(disk, core, halo);
  group.position.copy(point);
  const size = fixedSize || (point.distanceTo(eye) * Math.tan(7 * DEG)) / 6;
  group.scale.setScalar(size);
  group.lookAt(eye);
  disk.rotation.x = -1.15; // the disc tilted, seen at a slant
  group.userData = { size, disk, halo, dust, mist, infall };
  return group;
}
// ends it: the marks go at once, the pull and the narrow view fade out (stepSgrA); quiet: no caption to take away
function hideSgrA(quiet = false) {
  extras?.hide("sgrA");
  if (!sgrA) return;
  for (const o of sgrA.marks) o.removeFromParent();
  sgrA = null;
  clearLearnFigure(); // the lines of Sagittarius go with it, they stayed on at the next discovery
  if (!quiet) hideCaption();
}
// At the black hole of a trip (or of a step of the discovery that shows it): while the camera rests on it, it is drawn in very slowly, a
// little closer every second, never closer than HOLE_NEAREST; and the picture is pulled softly round it (pullPass, at most half as strong
// as from the Earth). A picture effect like the rest. Any flight or trip ends it.
const HOLE_NEAREST = 0.75; // map units from the core (the bright gas reaches 0.6, the dust 1.1)
let holeSince = 0;
function stepHoleApproach(now, dt) {
  const at = activeExo?.hole ? activeExo.group.position : null;
  const resting = at && !flight && (!trip || trip.phase === "done") && controls.target.distanceTo(at) < 0.05;
  if (!resting) return (holeSince = 0);
  if (!holeSince) holeSince = now;
  const d = camera.position.distanceTo(at);
  if (!REDUCED_MOTION && d > HOLE_NEAREST) camera.position.addScaledVector(camera.position.clone().sub(at).normalize(), -Math.min(d - HOLE_NEAREST, dt * 0.012));
}
function stepSgrA(now, dt) {
  if (sgrA?.hole) animateHole(sgrA.hole, now, 1 + 0.3 * sgrPull); // grows a little with the pull
  if (activeExo?.hole) animateHole(activeExo.hole, now);
  stepHoleApproach(now, dt);
  const atHole = holeSince && !sgrA && !REDUCED_MOTION ? Math.min(0.5, (now - holeSince) / 40) : 0; // in over twenty seconds
  const target = sgrA && !REDUCED_MOTION ? Math.min(1, Math.max(0, (now - sgrA.start) / 10)) : atHole; // in over ten seconds after the flight
  sgrPull += (target - sgrPull) * Math.min(1, dt * (sgrA || holeSince ? 0.8 : 2));
  if (sgrPull < 0.002) {
    if (pullPass.enabled || camera.fov !== 60) {
      pullPass.enabled = false;
      camera.fov = 60;
      camera.updateProjectionMatrix();
    }
    return;
  }
  const centre = sgrA ? sgrA.point : activeExo?.hole ? activeExo.group.position : null;
  if (centre) {
    const s = centre.clone().project(camera);
    pullPass.uniforms.uCenter.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5);
  }
  pullPass.enabled = true;
  pullPass.uniforms.uStrength.value = sgrPull;
  pullPass.uniforms.uAspect.value = camera.aspect;
  camera.fov = 60 - (60 - SGR_FOV) * sgrPull;
  camera.updateProjectionMatrix();
}

// The clouds of hyperspace (nebulaPass): in slowly with the jump, out slowly before the arrival, following the streaks of the trip.
// With them, 4 to 12 near objects per trip pass close by at random moments of the flight through hyperspace, each for about a second and
// a half, for a feeling of depth; they are planned when the trip enters hyperspace and gone when it ends. Invented like the hyperspace.
let nebula = 0;
let nearPlan = null; // { trip, objects: [{ start, life, angle, size, bright }] }
function planNearObjects(now) {
  const count = 4 + Math.floor(Math.random() * 9);
  const span = Math.max(3, (trip.film ?? 10) * 0.85);
  nearPlan = {
    trip,
    objects: Array.from({ length: count }, () => ({
      start: now + 0.5 + Math.random() * span,
      life: 1.1 + Math.random() * 0.6,
      angle: Math.random() * Math.PI * 2,
      size: 0.6 + Math.random() * 0.9,
      bright: 0.5 + Math.random() * 0.5,
    })),
  };
}
function stepNearObjects(now) {
  const slots = nebulaPass.uniforms.uObj.value;
  if (trip && trip.phase === "cruise" && nearPlan?.trip !== trip) planNearObjects(now);
  if (nearPlan && nearPlan.trip !== trip) nearPlan = null; // the trip is over: the objects are gone
  for (let i = 0; i < slots.length; i++) {
    const o = nearPlan?.objects[i];
    const p = o ? (now - o.start) / o.life : -1;
    if (o && p >= 0 && p <= 1) slots[i].set(o.angle, p, o.size, o.bright);
    else slots[i].set(0, 0, 0, 0);
  }
}
const nebulaAhead = new THREE.Vector3();
function stepNebula(now, dt) {
  // within the Solar System only a faint trace of it (a quarter), the full tunnel belongs to the trips between stars
  const target = trip && !REDUCED_MOTION ? (trip.warpTarget ?? 0) * (trip.mode === "solar" ? 0.25 : 1) : 0;
  nebula += (target - nebula) * Math.min(1, dt * 0.9);
  nebulaPass.enabled = nebula > 0.01;
  stepNearObjects(now);
  if (!nebulaPass.enabled) return;
  nebulaPass.uniforms.uStrength.value = nebula;
  nebulaPass.uniforms.uTime.value = now % 1000;
  nebulaPass.uniforms.uAspect.value = camera.aspect;
  camera.updateMatrixWorld();
  camera.getWorldDirection(nebulaAhead).multiplyScalar(1000).add(camera.position).project(camera);
  nebulaPass.uniforms.uCenter.value.set(nebulaAhead.x * 0.5 + 0.5, nebulaAhead.y * 0.5 + 0.5);
}

// The strength of the motion blur follows the speed of the flight (the slope of its smooth start and stop: zero at both ends, highest in the
// middle). Not for a visitor who asked for less motion.
const REDUCED_MOTION = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
let motion = 0;
function stepMotionBlur(dt) {
  let target = 0;
  if (flight?.blur && !flight.hold && !REDUCED_MOTION && !warpPass.enabled) {
    const u = Math.min(1, Math.max(0, (performance.now() - flight.start) / (flight.ms ?? FLIGHT_MS)));
    target = 0.09 * (4 * u * (1 - u));
  }
  motion += (target - motion) * Math.min(1, dt * 12);
  motionPass.enabled = motion > 0.004;
  motionPass.uniforms.uStrength.value = motion;
  if (motionPass.enabled) {
    // the point that the camera looks at, where it lands on the screen (the panels shift the picture, see layoutView)
    camera.updateMatrixWorld();
    warpAhead.copy(controls.target).project(camera);
    motionPass.uniforms.uCenter.value.set(warpAhead.x * 0.5 + 0.5, warpAhead.y * 0.5 + 0.5);
  }
}

// The streaks of the blur are made from stars that stand still, so they do not move, and it does not look like we fly past anything. In the
// hyperspace, streaks therefore fly towards us and past us from the point we look at, like stars would: a field of short lines in the space of
// the camera. Each line has an angle and a share of the screen radius, and moves in depth; the closer it gets, the further out it is on the screen.
const WARP_COUNT = 1400;
const WARP_FAR = 40;
const WARP_NEAR = 0.05;
const warpAngle = new Float32Array(WARP_COUNT);
const warpRho = new Float32Array(WARP_COUNT);
const warpZ = new Float32Array(WARP_COUNT);
for (let i = 0; i < WARP_COUNT; i++) {
  warpAngle[i] = Math.random() * Math.PI * 2;
  warpRho[i] = 0.15 + Math.random() * 1.1;
  warpZ[i] = -(WARP_NEAR + Math.random() * (WARP_FAR - WARP_NEAR));
}
const warpField = new THREE.LineSegments(
  new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(WARP_COUNT * 6), 3)),
  new THREE.LineBasicMaterial({ color: 0xdbe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false })
);
warpField.frustumCulled = false;
warpField.renderOrder = 20;
warpField.visible = false;
scene.add(camera); // the field is a child of the camera
camera.add(warpField);
function stepWarpField(dt) {
  warpField.visible = warp > 0.03;
  if (!warpField.visible) return;
  warpField.material.opacity = Math.min(0.6, warp * 0.7);
  const aspect = camera.aspect;
  const half = Math.tan((camera.fov * Math.PI) / 360);
  const speed = 30 + 40 * warp; // units per second, the field moves past the camera
  const length = 2 + 8 * warp; // the tail of a line is this far behind its head
  const position = warpField.geometry.getAttribute("position");
  for (let i = 0; i < WARP_COUNT; i++) {
    warpZ[i] += speed * dt;
    if (warpZ[i] > -WARP_NEAR) {
      warpZ[i] = -WARP_FAR;
      warpAngle[i] = Math.random() * Math.PI * 2;
      warpRho[i] = 0.15 + Math.random() * 1.1;
    }
    const cx = Math.cos(warpAngle[i]) * warpRho[i];
    const cy = Math.sin(warpAngle[i]) * warpRho[i];
    const zHead = warpZ[i];
    const zTail = Math.max(zHead - length, -WARP_FAR * 1.5);
    position.setXYZ(2 * i, cx * half * aspect * -zHead, cy * half * -zHead, zHead);
    position.setXYZ(2 * i + 1, cx * half * aspect * -zTail, cy * half * -zTail, zTail);
  }
  position.needsUpdate = true;
}


// ---------------------------------------------------------------------------------------------------------
// Pick the start or the target of a trip on the map: the button next to a field closes the planner and waits for one click, on a
// planet of a system that is shown or on the nearest star (the Sun counts). The name goes into the field and the planner opens again.
let picking = null; // "from", "to" or null
const pickHint = document.getElementById("pick-hint");
function startPicking(which) {
  picking = which;
  measuring = false;
  measureButton.setAttribute("aria-pressed", "false");
  togglePlanner(false);
  pickHint.hidden = false;
}
function stopPicking() {
  picking = null;
  pickHint.hidden = true;
  togglePlanner(true);
}
document.getElementById("plan-swap").addEventListener("click", () => {
  [planFrom.value, planTo.value] = [planTo.value, planFrom.value];
});
document.getElementById("plan-from-pick").addEventListener("click", () => startPicking("from"));
document.getElementById("plan-to-pick").addEventListener("click", () => startPicking("to"));
document.getElementById("pick-cancel").addEventListener("click", stopPicking);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && picking) stopPicking();
});
function pickForPlanner(x, y) {
  let name = null;
  // A planet first (the invisible spheres around them are easy to hit)...
  const systems = [solar, activeExo].filter((s) => s?.group.visible);
  raycaster.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  const hit = raycaster.intersectObjects(systems.flatMap((s) => s.bodies.map((b) => b.hit)), false)[0]?.object;
  for (const system of systems) {
    const body = system.bodies.find((b) => b.hit === hit);
    if (body && !body.visitor) name = system === solar ? planetLabel(body.name) : body.name;
  }
  // ...then the nearest star within 16 pixels.
  if (!name) {
    const position = points.geometry.getAttribute("position");
    let bestDistance = 16;
    const test = (label, p) => {
      pickTmp.copy(p).project(camera);
      if (pickTmp.z < -1 || pickTmp.z > 1) return;
      const d = Math.hypot(((pickTmp.x + 1) / 2) * innerWidth - x, ((1 - pickTmp.y) / 2) * innerHeight - y);
      if (d < bestDistance) {
        bestDistance = d;
        name = label;
      }
    };
    test(sunLabel(), new THREE.Vector3());
    stars.forEach((star, i) => test(star.hostname, new THREE.Vector3(position.getX(i), position.getY(i), position.getZ(i)).add(points.position)));
  }
  if (!name) return; // nothing there, the hint stays and the next click counts
  (picking === "from" ? planFrom : planTo).value = name;
  stopPicking();
}

// Measuring the distance between two stars: click "Measure distance", then two stars (or the Sun). The
// distance is the straight line in real space from the table positions. On the squeezed map that line is
// curved, so it is drawn through toMapPosition. This is the base for stage 2 of the planner (star to star).
let measuring = false;
let measureA = null;
let measureB = null;
const measureButton = document.getElementById("measure");
const measureNote = document.getElementById("measure-note");
const SUN_POINT = { hostname: "Sun", x: 0, y: 0, z: 0 };

// Alpha Centauri A and B, the bright pair beside Proxima. They have no confirmed planet, so the NASA table (stars.json) does not have them, and
// the Gaia layer has no entry for them either; they are added here as two stars without planets, each the companion of the other. Direction:
// Hipparcos, new reduction (van Leeuwen 2007, HIP 71683 and 71681), moved to J2000 by the proper motion as in src/build_constellation_stars.py.
// Distance (parallax 747.17 mas), radii and effective temperatures: Kervella et al. 2017, A&A 597, A137 ("The radii and limb darkenings of
// alpha Centauri A and B"), Table 5. Colour: teff_to_hex of src/transform.py. Spectral types G2 V and K1 V as in the learning path.
const ALPHA_CEN_COMMON = { sy_dist: 1.33838, dist_ly: 4.37, x: -1.63, y: -1.36, z: -3.81, st_mass: null, dist_from_gaia: false, rad_missing: false, teff_missing: false, planets: [] };
const ALPHA_CEN = [
  { ...ALPHA_CEN_COMMON, hostname: "Alpha Centauri A", ra: 219.9020577, dec: -60.8339939, glon: 315.73417, glat: -0.67966, st_teff: 5795, st_rad: 1.2234, st_spectype: "G2 V", color: "#ffefd5" },
  { ...ALPHA_CEN_COMMON, hostname: "Alpha Centauri B", ra: 219.8960952, dec: -60.8375288, glon: 315.73008, glat: -0.68171, st_teff: 5231, st_rad: 0.8632, st_spectype: "K1 V", color: "#ffe1a8" },
];
ALPHA_CEN[0].companion = ALPHA_CEN[1];
ALPHA_CEN[1].companion = ALPHA_CEN[0];
// The neighbourhood of the learning path Alpha Centauri: a line from the Sun to Proxima, one to Alpha Centauri A and B, and a green one between
// the two, with their distances (learn.js, neighborhoodText). On the map the two long lines lie close together and the green one is short:
// that is the point, Proxima and the pair are one system, 0.2 light years apart, and both are more than 4 light years from us.
let neighborhood = null;
// a small green ring that keeps its size on the screen (a mark, not a body)
function greenRing() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.strokeStyle = "#7cffb2";
  g.lineWidth = 5;
  g.beginPath();
  g.arc(32, 32, 24, 0, Math.PI * 2);
  g.stroke();
  const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), sizeAttenuation: false, depthTest: false, transparent: true }));
  ring.scale.set(0.03, 0.03, 1);
  return ring;
}
function showNeighborhood(on) {
  if (neighborhood) {
    scene.remove(neighborhood);
    neighborhood.traverse((o) => {
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
      allLabels.delete(o);
    });
    neighborhood = null;
  }
  if (!on || realScale) return null;
  // the view of the lines is the same however one comes to it: a system drawn before (Proxima, or A and B, from steps 2 and 3) goes
  if (activeExo) {
    disposeSystem(activeExo);
    activeExo = null;
  }
  current = null;
  hasStory = false;
  applyStoryVisibility();
  const tx = learn.neighborhoodText();
  const proxima = stars.find((s) => s.hostname === "Proxima Cen");
  const sun = new THREE.Vector3();
  const p = toMapPosition(proxima, new THREE.Vector3());
  const ab = toMapPosition(ALPHA_CEN[0], new THREE.Vector3());
  const group = new THREE.Group();
  const line = (from, to, color, opacity) =>
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([from, to]),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
    );
  group.add(line(sun, p, 0xff9a6a, 0.75), line(sun, ab, 0xfff0d0, 0.75), line(p, ab, 0x7cffb2, 1));
  const label = (text, at) => {
    const s = labelSprite(text);
    s.position.copy(at);
    group.add(s);
  };
  // the two long lines are only 2 degrees apart, so their labels sit at different places along them
  label(tx.sunProxima, sun.clone().lerp(p, 0.35));
  label(tx.sunAlpha, sun.clone().lerp(ab, 0.7));
  const pair = p.clone().add(ab).multiplyScalar(0.5);
  label(tx.system, pair.clone().add(new THREE.Vector3(0, 0.12, 0)));
  // a small green ring round Proxima and round A and B: from the side the green line between them is only a few pixels long
  for (const at of [p, ab]) {
    const ring = greenRing();
    ring.position.copy(at);
    group.add(ring);
  }
  scene.add(group);
  neighborhood = group;
  // the view: from the side of the lines, all three in the picture; the point looked at is moved right and down, so that the lines lie in
  // the free part of the screen, left of My Universe and above the cards at the bottom
  const mid = pair.clone().multiplyScalar(0.5);
  const side = pair.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  const position = mid.clone().add(side.multiplyScalar(3.4)).add(new THREE.Vector3(0, 0.4, 0));
  const forward = mid.clone().sub(position).normalize();
  const right = forward.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  const up = right.clone().cross(forward).normalize();
  const shift = right.multiplyScalar(0.75).add(up.multiplyScalar(-0.35));
  return { position: position.add(shift), target: mid.add(shift) };
}

// The stars of one system that are drawn one at a time (see exoSystem): the other is marked. 0.2 light years between Proxima and A, B, worked
// out from their positions (about 12,900 AU).
const NEIGHBOURS = {
  "Proxima Cen": { to: "Alpha Centauri A", label: "Alpha Centauri A, B", ly: 0.2 },
  "Alpha Centauri A": { to: "Proxima Cen", label: "Proxima Centauri", ly: 0.2 },
  "Alpha Centauri B": { to: "Proxima Cen", label: "Proxima Centauri", ly: 0.2 },
};
// The direction of a star on the sky as a direction of the map (the axes as in toMapPosition), from its right ascension and declination.
const skyDirection = (s) => {
  const ra = s.ra * DEG;
  const dec = s.dec * DEG;
  return new THREE.Vector3(Math.cos(dec) * Math.cos(ra), Math.sin(dec), -Math.cos(dec) * Math.sin(ra));
};

// Where the companion is drawn beside its star (map units): a picture place, not the distance. In reality the two are 11 to 35 times as far
// apart as the Earth and the Sun, and they go round each other in about 80 years. The two sizes are in the real ratio (B has 71 % of the
// radius of A); the gap is far too small against them, as every distance of the explanation mode.
const COMPANION_PLACE = 0.6;
const MEASURE_COLOR = 0xffd166;
const measureLine = new THREE.Line(
  new THREE.BufferGeometry(),
  new THREE.LineBasicMaterial({ color: MEASURE_COLOR, transparent: true, opacity: 0.9, depthTest: false })
);
const measureMarks = [0, 1].map(() => {
  const m = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: ringTexture(), sizeAttenuation: false, depthTest: false, transparent: true, color: MEASURE_COLOR })
  );
  m.scale.set(0.04, 0.04, 1);
  return m;
});
for (const o of [measureLine, ...measureMarks]) {
  o.visible = false;
  o.frustumCulled = false;
  o.renderOrder = 10;
  scene.add(o);
}

measureButton.addEventListener("click", () => {
  measuring = !measuring;
  updateToolsDot();
  measureButton.setAttribute("aria-pressed", String(measuring));
  if (!measuring) {
    measureA = measureB = null;
    for (const o of [measureLine, ...measureMarks]) o.visible = false;
  }
  buildPlanner();
});

function showMeasure() {
  const t = TRAVEL_UI[lang];
  measureNote.hidden = !measuring;
  measurePlanButton.hidden = !(measuring && measureB);
  if (!measuring) return;
  if (!measureA) measureNote.textContent = t.measureHint;
  else if (!measureB) measureNote.textContent = t.measureSecond(measureA.hostname);
  else {
    const ly = Math.hypot(measureB.x - measureA.x, measureB.y - measureA.y, measureB.z - measureA.z);
    measureNote.textContent = t.measureResult({ a: measureA.hostname, b: measureB.hostname, ly: fmt(ly, 1), pc: fmt(ly / 3.2616, 1) });
  }
}

function drawMeasure() {
  const marks = [measureA, measureB];
  marks.forEach((star, i) => {
    measureMarks[i].visible = !!star;
    if (star) toMapPosition(star, measureMarks[i].position);
  });
  measureLine.visible = !!(measureA && measureB);
  if (!measureLine.visible) return;
  const line = Array.from({ length: 97 }, (_, k) => {
    const u = k / 96;
    return toMapPosition(
      { x: measureA.x + (measureB.x - measureA.x) * u, y: measureA.y + (measureB.y - measureA.y) * u, z: measureA.z + (measureB.z - measureA.z) * u },
      new THREE.Vector3()
    );
  });
  measureLine.geometry.dispose();
  measureLine.geometry = new THREE.BufferGeometry().setFromPoints(line);
}

// The star nearest to the click on the screen, within 16 pixels. The Sun is part of the choice.
const pickTmp = new THREE.Vector3();
function pickMeasure(x, y) {
  const position = points.geometry.getAttribute("position");
  let best = null;
  let bestDistance = 16;
  const test = (star, p) => {
    pickTmp.copy(p).project(camera);
    if (pickTmp.z < -1 || pickTmp.z > 1) return; // behind the camera
    const d = Math.hypot(((pickTmp.x + 1) / 2) * innerWidth - x, ((1 - pickTmp.y) / 2) * innerHeight - y);
    if (d < bestDistance) {
      bestDistance = d;
      best = star;
    }
  };
  test(SUN_POINT, new THREE.Vector3());
  stars.forEach((star, i) => test(star, new THREE.Vector3(position.getX(i), position.getY(i), position.getZ(i)).add(points.position)));
  if (!best) return;
  if (measureB || !measureA) {
    measureA = best;
    measureB = null;
  } else if (best !== measureA) {
    measureB = best;
    explorer?.emit("measure");
    track("measure-use");
  }
  drawMeasure();
  showMeasure();
}

let daily = null; // the daily discovery, see daily.js
let explorer = null; // favourites, history and missions, see explorer.js
let auth = null; // the optional account, see auth.js
let skyEvents = null; // eclipses and meteor showers, see events.js
let universe = null; // the personal layer, see universe.js
let journal = null; // notes and collections, see journal.js
let myStar = null; // the star of the year of birth, see mystar.js
let birthSky = null; // astrology next to the real sky, see birthsky.js
let dayFlight = null; // the flight of the day, see dailyflight.js
let zoneGame = null; // the zone quiz, see zonegame.js
let sky = null; // the constellations, see constellations.js
let atlas = null; // the constellation atlas, see atlas.js
let skyZodiac = false; // the 12 zodiac signs between the real stars; always off at the start, not remembered
let skyOthers = false; // the other constellations, a separate switch
const tourBar = document.getElementById("tour");
let tourList = [];
let tourIndex = 0;
const skyButton = document.getElementById("constellations");
const skyNote = document.getElementById("constellations-note");
const skyOthersButton = document.getElementById("constellations-others");
function showSkyState() {
  const t = UI[lang];
  skyButton.textContent = skyZodiac ? t.zodiacOn : t.zodiacOff;
  skyButton.setAttribute("aria-pressed", String(skyZodiac));
  skyOthersButton.textContent = skyOthers ? t.othersOn : t.othersOff;
  skyOthersButton.setAttribute("aria-pressed", String(skyOthers));
  skyNote.textContent = t.zodiacNote;
  skyNote.hidden = !(skyZodiac || skyOthers);
}
// Two switches, the zodiac and the other constellations, so that the map is not full of lines.
skyButton.addEventListener("click", () => {
  skyZodiac = !skyZodiac;
  if (skyZodiac) track("constellations-zodiac");
  showSkyState();
});
skyOthersButton.addEventListener("click", () => {
  skyOthers = !skyOthers;
  if (skyOthers) track("constellations-others");
  showSkyState();
});
const welcome = document.getElementById("welcome");
const hintLine = document.getElementById("hint-line");
const TOUCH = window.matchMedia("(pointer: coarse)").matches;
const res = await fetch("data/stars.json");
const data = await res.json();
stars = [...data.stars, ...ALPHA_CEN];
rule = data.rule;
// The Sun is not in the NASA table, its radius and temperature are the textbook values.
const sunZone = zoneAu({ st_rad: 1, st_teff: 5772 });
addZone(solar, 0.3 * Math.sqrt(sunZone.inner), 0.3 * Math.sqrt(sunZone.outer));
// THE DISCOVERY TRAIL: a card in the dock starts it; it shows the discoveries of the library one after the other, in their order (rank 1 to
// N). Between two of them the ship jumps at the speed of light: the hyperspace streaks, and the bar says how long light itself needs for
// that way (worked out from the real places: the stars and nebulae from their sky position and distance, the places in the Solar System
// from the map, which keeps their real directions and distances from the Sun). The jump on the screen is a short film, the real time is in
// the bar. Nothing with mass can fly at the speed of light; the bar says that too.
const PATH_TEXT = {
  en: {
    kicker: "Discovery trail",
    card: "All discoveries, one after the other",
    jump: "At the speed of light",
    light: (t) => `light needs ${t} for this`,
    from: "from the Earth",
    read: "Read",
    note: "a thought experiment",
    near: "Right next door: no jump needed",
    prev: "Previous discovery",
    next: "Next discovery",
    close: "End the trail",
    units: { s: ["second", "seconds"], min: ["minute", "minutes"], h: ["hour", "hours"], d: ["day", "days"], y: ["year", "years"], my: "million years" },
  },
  de: {
    kicker: "Entdeckungspfad",
    card: "Alle Entdeckungen nacheinander",
    jump: "Mit Lichtgeschwindigkeit",
    light: (t) => `Licht braucht dafür ${t}`,
    from: "von der Erde",
    read: "Lesen",
    note: "ein Gedankenexperiment",
    near: "Gleich nebenan: kein Sprung nötig",
    prev: "Vorige Entdeckung",
    next: "Nächste Entdeckung",
    close: "Pfad beenden",
    units: { s: ["Sekunde", "Sekunden"], min: ["Minute", "Minuten"], h: ["Stunde", "Stunden"], d: ["Tag", "Tage"], y: ["Jahr", "Jahre"], my: "Millionen Jahre" },
  },
  ja: {
    kicker: "発見の小道",
    card: "すべての発見をひとつずつ",
    jump: "光の速さで",
    light: (t) => `光でも${t}かかります`,
    from: "地球から",
    read: "読む",
    note: "思考実験",
    near: "すぐとなり：ジャンプは不要",
    prev: "前の発見",
    next: "次の発見",
    close: "小道を終える",
    units: { s: ["秒", "秒"], min: ["分", "分"], h: ["時間", "時間"], d: ["日", "日"], y: ["年", "年"], my: "百万年" },
  },
  bg: {
    kicker: "Пътека на откритията",
    card: "Всички открития едно след друго",
    jump: "Със скоростта на светлината",
    light: (t) => `на светлината ѝ трябват ${t}`,
    from: "от Земята",
    read: "Прочети",
    note: "мисловен експеримент",
    near: "Съвсем наблизо: не е нужен скок",
    prev: "Предишно откритие",
    next: "Следващо откритие",
    close: "Край на пътеката",
    units: { s: ["секунда", "секунди"], min: ["минута", "минути"], h: ["час", "часа"], d: ["ден", "дни"], y: ["година", "години"], my: "милиона години" },
  },
};
const pathText = () => PATH_TEXT[lang] ?? PATH_TEXT.en;
// a time in seconds as words: "8 minutes", "4.2 years", "2.5 million years"
function lightTimeText(seconds) {
  const u = pathText().units;
  const say = (v, [one, many], digits = 0) => `${fmt(v, digits)}${lang === "ja" ? "" : " "}${Math.round(v * 10 ** digits) === 10 ** digits ? one : many}`;
  const years = seconds / SECONDS_PER_YEAR;
  if (seconds < 120) return say(Math.max(1, Math.round(seconds)), u.s);
  if (seconds < 7200) return say(Math.round(seconds / 60), u.min);
  if (seconds < 172800) return say(seconds / 3600, u.h, seconds < 36000 ? 1 : 0);
  if (years < 2) return say(Math.round(seconds / 86400), u.d);
  if (years < 1e6) return say(years, u.y, years < 100 ? 1 : 0);
  return `${fmt(years / 1e6, 1)}${lang === "ja" ? "" : " "}${u.my}`;
}
// ---- Three discoveries: the black hole of M87, the first gravitational waves, the DART impact
const M87 = { ra: 187.7059308, dec: 12.39112326, ly: 55e6 }; // place: NASA/IPAC NED; distance: ESO (eso1907)
const GW_PLACE = { ra: 120, dec: -70, ly: 1.3e9 }; // LIGO only says: in the southern sky. The spot itself is not known
const find4 = (en, de, ja, bg) => ({ de, ja, bg })[lang] ?? en;
// The black hole from close by, worked out in the browser: each point of the picture follows its ray of light backwards, bent by the pull of
// the hole (units: its radius), through a disc of hot gas. So the far side of the disc appears above and below the dark middle, and the
// side coming towards us is brighter. A simplified model, seen from a freely chosen angle.
const LENS_FRAGMENT = `
  uniform float uTime, uOn;
  varying vec2 vUv;
  ${NOISE_GLSL}
  void main() {
    vec2 uv = vUv * 2.0 - 1.0;
    float tilt = 0.2;
    vec3 eye = vec3(0.0, sin(tilt), cos(tilt)) * 22.0;
    vec3 fwd = -normalize(eye), right = vec3(1.0, 0.0, 0.0), up = cross(right, fwd);
    vec3 pos = eye, dir = normalize(fwd * 22.0 + (right * uv.x + up * uv.y) * 10.0);
    vec3 turn = cross(pos, dir);
    float h2 = dot(turn, turn);
    vec3 col = vec3(0.0);
    float seen = 0.0;
    for (int i = 0; i < LENS_STEPS; i++) {
      float r = length(pos);
      if (r < 1.0) { seen = 1.0; break; }
      if (r > 30.0 && dot(pos, dir) > 0.0) break;
      float step = clamp(r * 0.07, 0.04, 1.2) * (160.0 / float(LENS_STEPS));
      vec3 last = pos;
      dir += -1.5 * h2 * pos / pow(r, 5.0) * step;
      pos += dir * step;
      if (pos.y * last.y < 0.0) {
        vec3 hit = mix(last, pos, last.y / (last.y - pos.y));
        float d = length(hit.xz);
        if (d > 2.4 && d < 8.5) {
          float a = atan(hit.z, hit.x) + uTime * 2.4 / pow(d, 1.5);
          float swirl = fbm(vec3(cos(a) * d * 0.9, sin(a) * d * 0.9, d * 1.7));
          float bands = 0.55 + 0.45 * sin(d * 5.0 + swirl * 6.0);
          float gas = (0.35 + 1.3 * swirl * bands) * smoothstep(2.4, 3.1, d) * (1.0 - smoothstep(5.0, 8.5, d));
          vec3 way = normalize(vec3(-hit.z, 0.0, hit.x)) * sqrt(0.5 / d);
          float boost = pow(1.0 / (1.0 - dot(way, -normalize(dir))), 3.0);
          float heat = clamp((8.0 - d) / 5.4, 0.0, 1.0);
          vec3 glow = mix(vec3(0.75, 0.16, 0.02), vec3(1.0, 0.62, 0.18), smoothstep(0.15, 0.65, heat));
          glow = mix(glow, vec3(1.0, 0.95, 0.82), smoothstep(0.65, 1.0, heat));
          float cover = clamp(gas * 1.1, 0.0, 1.0);
          col += (1.0 - seen) * glow * gas * boost * (0.5 + heat);
          seen += (1.0 - seen) * cover;
        }
      }
    }
    col = col / (1.0 + col * 0.45);
    float edge = 1.0 - smoothstep(0.88, 1.0, length(uv));
    gl_FragColor = vec4(col, max(seen, min(1.0, dot(col, vec3(0.5)))) * uOn * edge);
  }`;
EXHIBITS.m87 = {
  note: "m87Note",
  hideSolar: true,
  label: () => `M87 · ${find4("55 million light years", "55 Millionen Lichtjahre", "5500万光年", "55 милиона светлинни години")}`,
  place() {
    const point = skyPoint(M87);
    return { point, eye: skyEye(point) };
  },
  build(point, eye) {
    const group = new THREE.Group();
    const size = point.distanceTo(eye) * Math.tan((IS_MOBILE ? 12 : 17) * DEG);
    const galaxy = new THREE.Group();
    const random = mulberry(87);
    galaxy.add(glowSprite(0xffe2b0, 2.4, 0.35), glowSprite(0xfff0d2, 1.1, 0.5), glowSprite(0xffffff, 0.22, 0.9));
    // a giant elliptical galaxy: a smooth ball of old stars, no spiral arms
    const stars = new Float32Array((IS_MOBILE ? 3000 : 9000) * 3);
    for (let i = 0; i < stars.length; i += 3) {
      const r = random() ** 2.2 * 1.25, y = random() * 2 - 1, a = random() * Math.PI * 2, w = Math.sqrt(1 - y * y);
      stars.set([r * w * Math.cos(a), r * y * 0.85, r * w * Math.sin(a)], i);
    }
    const dust = new THREE.BufferGeometry();
    dust.setAttribute("position", new THREE.BufferAttribute(stars, 3));
    galaxy.add(new THREE.Points(dust, new THREE.PointsMaterial({ map: glowTexture(), color: 0xffdca8, size: size * 0.012, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })));
    // the jet from the middle, with its knots
    const jet = new THREE.Group();
    const way = new THREE.Vector3(0.86, 0.45, 0.12).normalize();
    for (let i = 1; i <= 60; i++) {
      const knot = i % 13 === 0;
      const blob = glowSprite(0x8fb8ff, (0.025 + i * 0.0011) * (knot ? 2 : 1), knot ? 0.95 : 0.55 * (1 - i / 80));
      blob.position.copy(way).multiplyScalar(i * 0.018);
      blob.position.z += (random() - 0.5) * 0.015;
      jet.add(blob);
    }
    galaxy.add(jet);
    // the picture of the Event Horizon Telescope, drawn after it: an orange ring, brighter below, round the dark shadow
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const g = canvas.getContext("2d");
    g.filter = "blur(11px)";
    g.lineWidth = 34;
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const bright = 0.35 + 0.65 * Math.max(0, Math.cos(a - Math.PI * 0.55)) ** 1.4;
      g.strokeStyle = `rgb(${Math.round(120 + 135 * bright)}, ${Math.round(35 + 170 * bright * bright)}, ${Math.round(10 + 60 * bright ** 3)})`;
      g.beginPath();
      g.arc(128, 128, 58, a, a + 0.12);
      g.stroke();
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
    const lens = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 2.9),
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uOn: { value: 0 } },
        defines: { LENS_STEPS: IS_MOBILE ? 90 : 160 },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: LENS_FRAGMENT,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      })
    );
    group.add(galaxy, lens, ring);
    group.position.copy(point);
    group.scale.setScalar(size);
    // three looks, one after the other: the galaxy, the black hole as a model, and what the telescopes saw
    const words = find4(
      ["▶ Zoom to the black hole", "▶ What the telescopes saw", "◀ Back to the galaxy"],
      ["▶ Zum Schwarzen Loch zoomen", "▶ Was die Teleskope sahen", "◀ Zurück zur Galaxie"],
      ["▶ ブラックホールへ", "▶ 望遠鏡が見たもの", "◀ 銀河にもどる"],
      ["▶ Към черната дупка", "▶ Какво видяха телескопите", "◀ Обратно към галактиката"]
    );
    const show = (level) => {
      group.userData.level = level;
      const b = document.getElementById("exhibit-button");
      if (b) b.textContent = words[level];
    };
    const button = { text: words[0], press: () => show((group.userData.level + 1) % 3) };
    group.userData = { galaxy, lens, ring, jet, button, level: 0, weight: [1, 0, 0], last: performance.now() };
    group.userData.stage = (id) => show(id === "m87hole" ? 1 : id === "m87ring" ? 2 : 0);
    return group;
  },
  step(model, t, now) {
    const d = model.userData;
    // by the clock, not by the frame: the same speed on any device
    const dt = Math.min(0.2, (performance.now() - d.last) / 1000);
    d.last = performance.now();
    d.weight.forEach((w, i) => {
      const want = d.level === i ? 1 : 0;
      d.weight[i] = REDUCED_MOTION ? want : w + (want - w) * Math.min(1, dt * 2.2);
    });
    const [far, near, photo] = d.weight;
    d.galaxy.scale.setScalar(1 + (1 - far) * 5);
    d.galaxy.visible = far > 0.05;
    d.galaxy.traverse((o) => {
      if (!o.material) return;
      o.material.userData.full ??= o.material.opacity;
      o.material.opacity = o.material.userData.full * far;
    });
    d.lens.visible = near > 0.02;
    d.lens.quaternion.copy(camera.quaternion);
    d.lens.scale.setScalar(0.15 + 0.85 * near);
    d.lens.material.uniforms.uOn.value = near;
    d.lens.material.uniforms.uTime.value = now % 1000;
    d.ring.visible = photo > 0.02;
    d.ring.material.opacity = photo;
    d.ring.scale.setScalar(1.25);
    d.jet.children.forEach((blob, i) => blob.scale.setScalar((0.025 + (i + 1) * 0.0011) * ((i + 1) % 13 === 0 ? 2 : 1) * (1 + 0.15 * Math.sin(now * 3 - i * 0.4))));
  },
};
// the signal as sound: LIGO's frequencies are within hearing, 35 Hz rising to about 150 Hz in two tenths of a second; played again three
// times as high, so that small loudspeakers can be heard
function playChirp() {
  const Audio = window.AudioContext ?? window.webkitAudioContext;
  if (!Audio) return;
  const audio = (playChirp.audio ??= new Audio());
  audio.resume();
  for (const [at, factor] of [[0, 1], [0.7, 1], [1.5, 3], [2.2, 3]]) {
    const o = audio.createOscillator(), gain = audio.createGain(), start = audio.currentTime + 0.05 + at;
    o.frequency.setValueAtTime(35 * factor, start);
    o.frequency.exponentialRampToValueAtTime(150 * factor, start + 0.2);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.4, start + 0.19);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.26);
    o.connect(gain).connect(audio.destination);
    o.start(start);
    o.stop(start + 0.3);
  }
}
const GW_FILM = 13, GW_MERGE = 8;
// where the two stand at the time f of the film: closer and faster, until they are one
function gwAt(f) {
  const left = Math.max(0, 1 - f / GW_MERGE); // 1 at the start, 0 when they meet
  return { left, sep: 0.12 + 0.6 * left ** 0.35, angle: 24 * (1 - left ** 0.6) + Math.min(f, GW_MERGE) * 0.8 };
}
// the wave at the distance r and direction a, at the time f: what was sent out earlier is now further out (two arms, wound up into a spiral)
const GW_WAVE_GLSL = `
  uniform float uF, uMerge;
  float gwWave(float r, float a) {
    float sent = uF - r * 1.5; // when this ripple left the middle
    if (sent < 0.0) return 0.0;
    float left = max(0.0, 1.0 - sent / uMerge);
    float angle = 24.0 * (1.0 - pow(left, 0.6)) + min(sent, uMerge) * 0.8;
    float amp = 0.045 + 0.2 * pow(1.0 - left, 3.0);
    if (sent > uMerge) {
      angle += (sent - uMerge) * 11.0;
      amp = 0.26 * exp(-(sent - uMerge) * 1.7);
    }
    return sin(2.0 * (a - angle)) * amp * smoothstep(0.12, 0.45, r) / (0.55 + r * 0.9);
  }`;
EXHIBITS.gw = {
  note: "gwNote",
  hideSolar: true,
  label: () => "GW150914",
  place() {
    const point = skyPoint(GW_PLACE);
    return { point, eye: skyEye(point) };
  },
  build(point, eye) {
    const group = new THREE.Group();
    const size = point.distanceTo(eye) * Math.tan((IS_MOBILE ? 14 : 19) * DEG);
    const uniforms = { uF: { value: 0 }, uMerge: { value: GW_MERGE }, uSep: { value: 0.7 }, uAngle: { value: 0 }, uOne: { value: 0 } };
    // the sheet stands for space itself: a picture of the waves, which stretch and squeeze it. Each black hole presses its own dent into it
    const cells = IS_MOBILE ? 150 : 280;
    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 4.2, cells, cells),
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `uniform float uSep, uAngle, uOne; varying vec2 vXY; varying float vH, vWell; ${GW_WAVE_GLSL}
          float dent(vec2 p, vec2 c, float depth) { vec2 d = p - c; return -depth / (1.0 + 60.0 * dot(d, d)); }
          void main() {
            vec2 p = position.xy;
            vXY = p;
            vec2 way = vec2(cos(uAngle), sin(uAngle)) * uSep;
            vWell = mix(dent(p, way * 0.45, 0.24) + dent(p, -way * 0.55, 0.2), dent(p, vec2(0.0), 0.42), uOne);
            vH = gwWave(length(p), atan(p.y, p.x));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, vH * 0.62 + vWell, 1.0);
          }`,
        fragmentShader: `varying vec2 vXY; varying float vH, vWell;
          void main() {
            vec2 cell = abs(fract(vXY * 11.0) - 0.5);
            float line = smoothstep(0.43, 0.5, max(cell.x, cell.y));
            float edge = 1.0 - smoothstep(1.25, 2.1, length(vXY));
            float crest = clamp(vH * 8.0, 0.0, 1.0), trough = clamp(-vH * 8.0, 0.0, 1.0);
            vec3 col = vec3(0.12, 0.26, 0.62);
            col = mix(col, vec3(0.45, 0.9, 1.0), crest);
            col = mix(col, vec3(0.55, 0.2, 0.85), trough);
            col = mix(col, vec3(1.0, 0.65, 0.3), clamp(-vWell * 4.0, 0.0, 1.0));
            float alpha = line * (0.55 + crest + trough * 0.5) + 0.1 + crest * 0.55 + trough * 0.25;
            gl_FragColor = vec4(col * (1.0 + crest * 0.6), clamp(alpha, 0.0, 1.0) * edge);
          }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    // dust floating in the space round them: it is moved by the same waves
    const random = mulberry(1509);
    const count = IS_MOBILE ? 900 : 2600;
    const spots = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 0.25 + Math.sqrt(random()) * 1.7, a = random() * Math.PI * 2;
      spots.set([Math.cos(a) * r, Math.sin(a) * r, (random() - 0.3) * 0.5], i * 3);
    }
    const dustShape = new THREE.BufferGeometry();
    dustShape.setAttribute("position", new THREE.BufferAttribute(spots, 3));
    const dust = new THREE.Points(dustShape, new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `varying float vH; ${GW_WAVE_GLSL}
        void main() {
          float r = length(position.xy), a = atan(position.y, position.x);
          vH = gwWave(r, a);
          vec3 p = position;
          p.xy *= 1.0 + vH * 0.5; // stretched and squeezed
          p.z += vH;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = 2.0 + abs(vH) * 22.0;
        }`,
      fragmentShader: `varying float vH;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(mix(vec3(0.55, 0.65, 1.0), vec3(1.0), clamp(vH * 8.0, 0.0, 1.0)), (1.0 - smoothstep(0.2, 0.5, d)) * (0.3 + clamp(abs(vH) * 5.0, 0.0, 0.7)));
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    dust.frustumCulled = false;
    const hole = (r) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), new THREE.MeshBasicMaterial({ color: 0x000000 }));
      const rim = new THREE.Mesh(
        new THREE.SphereGeometry(r * 1.3, 64, 48),
        new THREE.ShaderMaterial({
          vertexShader: "varying vec3 vN, vV; void main() { vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }",
          fragmentShader: "varying vec3 vN, vV; void main() { float mu = abs(dot(normalize(vN), normalize(vV))); float thin = exp(-pow((mu - 0.62) / 0.05, 2.0)); float soft = smoothstep(0.0, 0.62, mu) * (1.0 - step(0.64, mu)); gl_FragColor = vec4(mix(vec3(1.0, 0.5, 0.2), vec3(1.0, 0.92, 0.75), thin), thin + soft * 0.45); }",
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      mesh.add(rim);
      return mesh;
    };
    // the sizes against one another: a black hole's radius grows with its mass (36, 29 and 62 times the Sun)
    const big = hole(0.0036 * 36), small = hole(0.0036 * 29), one = hole(0.0036 * 62);
    // the paths they have just taken
    const trail = (color) => {
      const shape = new THREE.BufferGeometry();
      shape.setAttribute("position", new THREE.BufferAttribute(new Float32Array(90 * 3), 3));
      shape.setAttribute("color", new THREE.BufferAttribute(new Float32Array(90 * 3).map((_, i) => color[i % 3] * (1 - Math.floor(i / 3) / 90)), 3));
      const line = new THREE.Line(shape, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending }));
      line.frustumCulled = false;
      return line;
    };
    const trails = [trail([1, 0.7, 0.35]), trail([0.5, 0.8, 1])];
    const flash = glowSprite(0xcfe0ff, 1, 0);
    const tilt = new THREE.Group();
    tilt.add(sheet, dust, ...trails, big, small, one, flash);
    tilt.rotation.x = -1.05;
    // the signal as a curve, drawn along with the film: the wiggles get faster and higher, then it is over
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const graph = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false }));
    graph.scale.set(1.35, 0.3375, 1);
    graph.position.set(0, 0.6, 0);
    group.add(tilt, graph);
    group.position.copy(point);
    group.scale.setScalar(size);
    group.lookAt(eye);
    const press = () => {
      // the voice waits while the signal sounds, then goes on where it was
      if (window.speechSynthesis?.speaking) {
        speechSynthesis.pause();
        clearTimeout(press.after);
        press.after = setTimeout(() => speechSynthesis.resume(), 3000);
      }
      playChirp();
      group.userData.start = null;
      group.userData.jump = GW_MERGE - 3;
    };
    const caption = find4("The signal", "Das Signal", "信号", "Сигналът");
    // how it was measured, as a sketch: a laser, a splitter, two arms of 4 km at a right angle with a mirror at each end, and the
    // light meter. A passing wave makes one arm longer while the other gets shorter (enormously overdrawn here).
    const ligo = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.CircleGeometry(1.25, 64), new THREE.MeshBasicMaterial({ color: 0x1c2434, transparent: true, opacity: 0.92 }));
    plate.position.z = -0.08;
    const solid = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.3, emissive: color, emissiveIntensity: 0.18 });
    const box = (w, h, deep, color, x, y, to = ligo) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, deep), solid(color));
      mesh.position.set(x, y, deep / 2 - 0.07);
      to.add(mesh);
      return mesh;
    };
    const corner = new THREE.Vector2(-0.55, -0.55), LONG = 1.35;
    const arms = [0, 1].map((k) => {
      const arm = new THREE.Group();
      arm.position.set(corner.x, corner.y, 0);
      arm.rotation.z = k ? Math.PI / 2 : 0;
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, LONG, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xc9d2de, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
      tube.rotation.z = Math.PI / 2;
      tube.position.x = LONG / 2;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, LONG, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
      beam.rotation.z = Math.PI / 2;
      beam.position.x = LONG / 2;
      const flashes = [0, 1].map(() => {
        const f = glowSprite(0xff8070, 0.13, 1);
        arm.add(f);
        return f;
      });
      const end = new THREE.Group();
      end.position.x = LONG;
      box(0.14, 0.18, 0.13, 0x8b96a8, 0.06, 0, end);
      box(0.025, 0.13, 0.17, 0xeaf4ff, -0.015, 0, end); // the mirror
      arm.add(tube, beam, end);
      ligo.add(arm);
      return { arm, tube, beam, end, flashes };
    });
    box(0.22, 0.22, 0.14, 0x98a4b8, corner.x, corner.y);
    box(0.05, 0.2, 0.17, 0x7fe6ff, corner.x, corner.y).rotation.z = Math.PI / 4; // the splitter
    box(0.24, 0.13, 0.11, 0xb03a32, corner.x - 0.34, corner.y);
    box(0.13, 0.18, 0.11, 0x2f9e6a, corner.x, corner.y - 0.32);
    for (const [x, y, w, h] of [[corner.x - 0.17, corner.y, 0.2, 0.024], [corner.x, corner.y - 0.17, 0.024, 0.2]]) box(w, h, 0.02, 0xff3b30, x, y);
    const lamp = new THREE.DirectionalLight(0xffffff, 1.8);
    lamp.position.set(-0.4, 0.3, 1);
    ligo.add(plate, lamp, lamp.target, new THREE.AmbientLight(0xffffff, 0.5));
    ligo.rotation.x = -0.75;
    ligo.visible = false;
    group.add(ligo);
    group.updateMatrixWorld(true);
    const names = [
      [find4("Laser", "Laser", "レーザー", "Лазер"), corner.x - 0.34, corner.y + 0.17],
      [find4("Light meter", "Lichtmesser", "光の検出器", "Светломер"), corner.x, corner.y - 0.52],
      [find4("Mirror", "Spiegel", "鏡", "Огледало"), corner.x + LONG, corner.y + 0.2],
      [find4("Mirror", "Spiegel", "鏡", "Огледало"), corner.x + 0.22, corner.y + LONG],
      [find4("Arm: 4 km", "Arm: 4 km", "腕: 4 km", "Рамо: 4 km"), corner.x + LONG / 2, corner.y + 0.16],
      [find4("LIGO detector (sketch, motion overdrawn)", "LIGO-Detektor (Skizze, Bewegung übertrieben)", "LIGO検出器（模式図）", "Детектор LIGO (скица)"), 0, -1.12],
    ].map(([text, x, y], i) => {
      const mark = labelSprite(text, i === 5 ? 512 : 256);
      mark.position.copy(ligo.localToWorld(new THREE.Vector3(x, y, 0.15)));
      mark.userData.always = true;
      mark.visible = false;
      return mark;
    });
    group.userData = { tilt, ligo, arms, names, extraMarks: names, uniforms, big, small, one, flash, trails, graph, canvas, caption, drawn: -1, start: null, button: { text: find4("▶ Hear the signal", "▶ Das Signal hören", "▶ 信号を聞く", "▶ Чуй сигнала"), press } };
    group.userData.stage = (id) => {
      const d = group.userData;
      d.ligo.visible = id === "gwligo";
      d.tilt.visible = d.graph.visible = !d.ligo.visible;
      for (const mark of d.names) mark.visible = d.ligo.visible;
    };
    return group;
  },
  step(model, t, now) {
    const d = model.userData;
    if (d.ligo.visible) {
      const wave = REDUCED_MOTION ? 0 : Math.sin(now * 2.2);
      d.arms.forEach(({ tube, beam, end, flashes }, k) => {
        const s = 1 + (k ? -1 : 1) * wave * 0.07;
        tube.scale.y = beam.scale.y = s;
        tube.position.x = beam.position.x = (1.35 * s) / 2;
        end.position.x = 1.35 * s;
        // light out to the mirror and back
        flashes.forEach((f, j) => {
          const way = (now * 0.55 + j * 0.5) % 1;
          f.position.x = 1.35 * s * (1 - Math.abs(1 - way * 2));
        });
      });
    }
    if (d.start === null) {
      d.start = now - (d.jump ?? 0);
      d.jump = 0;
    }
    const f = REDUCED_MOTION ? 5 : (now - d.start) % GW_FILM;
    const { sep, angle } = gwAt(f);
    const merged = f >= GW_MERGE;
    d.uniforms.uF.value = f;
    d.uniforms.uSep.value = sep;
    d.uniforms.uAngle.value = angle;
    d.uniforms.uOne.value = THREE.MathUtils.smoothstep(f, GW_MERGE - 0.3, GW_MERGE + 0.1);
    d.big.visible = d.small.visible = !merged;
    d.one.visible = merged;
    d.big.position.set(Math.cos(angle) * sep * 0.45, Math.sin(angle) * sep * 0.45, 0);
    d.small.position.set(-Math.cos(angle) * sep * 0.55, -Math.sin(angle) * sep * 0.55, 0);
    d.trails.forEach((line, k) => {
      line.visible = !merged;
      const p = line.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const was = gwAt(Math.max(0, f - i * 0.011));
        const reach = was.sep * (k ? -0.55 : 0.45);
        p.setXYZ(i, Math.cos(was.angle) * reach, Math.sin(was.angle) * reach, 0);
      }
      p.needsUpdate = true;
    });
    const ring = merged ? Math.exp(-(f - GW_MERGE) * 1.4) : 0;
    d.one.scale.setScalar(1 + ring * 0.2 * Math.sin((f - GW_MERGE) * 22));
    d.flash.material.opacity = ring * 0.85;
    d.flash.scale.setScalar(0.3 + (1 - ring) * 2.2);
    // the curve, up to now (redrawn a few times a second)
    const tick = Math.floor(f * 15);
    if (tick === d.drawn) return;
    d.drawn = tick;
    const g = d.canvas.getContext("2d");
    g.clearRect(0, 0, 512, 128);
    g.fillStyle = "rgba(8, 14, 34, 0.72)";
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = "#aebbe0";
    g.font = "20px system-ui, sans-serif";
    g.fillText(d.caption, 12, 24);
    g.strokeStyle = "#7fe6ff";
    g.lineWidth = 2.5;
    g.beginPath();
    const until = Math.min(f, GW_FILM - 1);
    for (let u = 0; u <= until; u += 0.012) {
      const past = gwAt(u);
      let phase = 2 * past.angle, amp = 0.12 + 0.88 * (1 - past.left) ** 3;
      if (u > GW_MERGE) {
        phase += (u - GW_MERGE) * 22;
        amp = Math.exp(-(u - GW_MERGE) * 2.2);
      }
      const x = 12 + (u / (GW_FILM - 1)) * 488, y = 76 + Math.sin(phase) * amp * 42;
      if (u === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    d.graph.material.map.needsUpdate = true;
  },
};
const DART_FILM = 16, DART_HIT = 5;
// The look of the two, after NASA's reading of DART's pictures (30 July 2024): Didymos has a ridge round its middle, smooth ground low down
// and rocky, cratered high ground; Dimorphos is strewn with boulders of many sizes. The details are our own, made up in the browser; the
// grey is a choice for the picture.
function rockSkin(seed) {
  const w = IS_MOBILE ? 512 : 1024, h = w / 2;
  const colour = document.createElement("canvas"), relief = document.createElement("canvas");
  colour.width = relief.width = w;
  colour.height = relief.height = h;
  const random = mulberry(seed);
  const c = colour.getContext("2d"), r = relief.getContext("2d");
  // broad patches, worked out on the ball itself so that no seam shows, on a small canvas drawn larger
  const small = document.createElement("canvas");
  small.width = 256;
  small.height = 128;
  const s = small.getContext("2d");
  const image = s.createImageData(256, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 256; x++) {
      const a = (x / 256) * Math.PI * 2, b = (y / 128) * Math.PI;
      const q = { x: Math.sin(b) * Math.cos(a) + seed, y: Math.cos(b), z: Math.sin(b) * Math.sin(a) };
      const v = 128 + rough(q, 2.2) * 55 + rough(q, 7) * 45 + rough(q, 19) * 30;
      image.data.set([v * 1.04, v, v * 0.93, 255], (y * 256 + x) * 4);
    }
  s.putImageData(image, 0, 0);
  c.drawImage(small, 0, 0, w, h);
  r.fillStyle = "#808080";
  r.fillRect(0, 0, w, h);
  // grain: pebbles, each lit on one side
  for (let i = 0; i < w * 14; i++) {
    const x = random() * w, y = random() * h, size = 0.5 + random() ** 4 * (w / 220);
    const light = random() < 0.5;
    c.fillStyle = light ? `rgba(205,196,182,${0.1 + random() * 0.25})` : `rgba(35,30,26,${0.1 + random() * 0.3})`;
    r.fillStyle = light ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.35)";
    for (const g of [c, r]) {
      g.beginPath();
      g.arc(x, y, size, 0, Math.PI * 2);
      g.fill();
    }
  }
  const texture = (canvas, srgb) => {
    const map = new THREE.CanvasTexture(canvas);
    if (srgb) map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  };
  return { map: texture(colour, true), bumpMap: texture(relief, false) };
}
function asteroid(radius, seed, { ridge = 0, squash = 1, boulders = 600, smoothMiddle = false, craters = 0, lumpy = 0.05, stretch = null }) {
  const random = mulberry(seed + 5);
  const holes = Array.from({ length: craters }, () => ({ at: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), size: 0.12 + random() ** 2 * 0.3 }));
  const lumps = Array.from({ length: 7 }, () => ({ at: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), high: (random() - 0.5) * 2 * lumpy }));
  // how far the ground is from the middle, in the direction n
  const height = (n) => {
    let k = 1 + rough({ x: n.x + seed, y: n.y, z: n.z }, 1.5) * 0.16 + rough({ x: n.x, y: n.y + seed, z: n.z }, 5) * 0.05 + rough({ x: n.x, y: n.y, z: n.z + seed }, 17) * 0.016;
    k += ridge * Math.max(0, 1 - Math.abs(n.y) * 1.5) ** 2 * (1 + 0.45 * n.x + 0.3 * n.z); // the ridge round the middle, not even all round
    for (const lump of lumps) k += lump.high * Math.exp(-n.distanceToSquared(lump.at) * 2.6);
    for (const hole of holes) {
      const d = n.distanceTo(hole.at) / hole.size;
      if (d < 1.4) k += hole.size * 0.12 * (d < 1 ? d * d - 0.75 : 0.25 * (1 - (d - 1) / 0.4));
    }
    return k;
  };
  const onGround = (n, v) => {
    v.set(n.x, n.y * squash, n.z).multiplyScalar(radius * height(n));
    return stretch ? v.multiply(stretch) : v;
  };
  const geometry = new THREE.SphereGeometry(1, IS_MOBILE ? 128 : 256, IS_MOBILE ? 96 : 192);
  const position = geometry.attributes.position;
  const n = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    onGround(n.fromBufferAttribute(position, i).normalize(), v);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  const skin = rockSkin(seed);
  const material = new THREE.MeshStandardMaterial({ color: 0xb9b2a8, ...skin, bumpScale: 2.5, roughness: 0.96, metalness: 0 });
  const body = new THREE.Mesh(geometry, material);
  // the boulders: a few jagged shapes, many times, many small ones and few big ones
  const shapes = [1, 2, 3].map((k) => {
    const rock = new THREE.IcosahedronGeometry(1, 1);
    const p = rock.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      v.multiplyScalar(1 + rough({ x: v.x + k * 3, y: v.y, z: v.z }, 1.7) * 0.9);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    rock.computeVertexNormals();
    return rock;
  });
  const stone = new THREE.MeshStandardMaterial({ color: 0xaaa298, map: skin.map, roughness: 0.93, flatShading: true });
  const per = Math.round((boulders * (IS_MOBILE ? 0.5 : 1)) / shapes.length);
  const turn = new THREE.Object3D();
  for (const shape of shapes) {
    const many = new THREE.InstancedMesh(shape, stone, per);
    for (let i = 0; i < per; i++) {
      do n.set(random() - 0.5, random() - 0.5, random() - 0.5);
      while (n.lengthSq() > 0.25 || n.lengthSq() < 0.01 || (smoothMiddle && Math.abs(n.normalize().y) < 0.45 && random() < 0.93));
      n.normalize();
      const size = radius * (0.012 + random() ** 7 * 0.14);
      onGround(n, turn.position).multiplyScalar(1 - (size / radius) * 0.15); // sunk a little into the ground
      turn.rotation.set(random() * 6, random() * 6, random() * 6);
      turn.scale.set(size * (0.8 + random() * 0.6), size * (0.5 + random() * 0.5), size * (0.8 + random() * 0.6));
      turn.updateMatrix();
      many.setMatrixAt(i, turn.matrix);
      many.setColorAt(i, new THREE.Color().setScalar(0.75 + random() * 0.45));
    }
    body.add(many);
  }
  return body;
}
// The probe DART after NASA's pictures of it, simplified: a box wrapped in crinkled gold foil, two very long roll-out wings of solar cells,
// the camera tube in front, a flat round antenna, an ion engine at the back and small thrusters at the corners. Far too big in the scene.
function dartModel() {
  const { alu, white, dark } = probeMaterials();
  const canvas = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), mulberry(w + h));
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  };
  const foil = canvas(256, 256, (g, random) => {
    g.fillStyle = "#b98a34";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const x = random() * 256, y = random() * 256, s = 4 + random() * 22;
      g.fillStyle = random() < 0.5 ? `rgba(255,226,140,${random() * 0.4})` : `rgba(96,62,14,${random() * 0.4})`;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (random() - 0.5) * s * 2, y + random() * s);
      g.lineTo(x + random() * s, y + (random() - 0.5) * s);
      g.fill();
    }
  });
  const cellMap = canvas(512, 128, (g, random) => {
    g.fillStyle = "#c9c2b2";
    g.fillRect(0, 0, 512, 128);
    for (let x = 0; x < 32; x++)
      for (let y = 0; y < 8; y++) {
        g.fillStyle = `hsl(222, 62%, ${14 + random() * 11}%)`;
        g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
        g.fillStyle = "rgba(190,205,235,0.35)";
        g.fillRect(x * 16 + 8, y * 16 + 1, 1, 14);
      }
  });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffffff, map: foil, bumpMap: foil, bumpScale: 4, metalness: 0.75, roughness: 0.38, emissive: 0x3a2608 });
  const cells = new THREE.MeshStandardMaterial({ map: cellMap, metalness: 0.35, roughness: 0.3, emissive: 0x0a1238 });
  const probe = new THREE.Group();
  const part = (geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    probe.add(mesh);
    return mesh;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const tube = (r1, r2, h) => new THREE.CylinderGeometry(r1, r2, h, 24);
  part(box(0.042, 0.046, 0.046), gold); // the body, forward is +z
  for (const x of [-0.0212, 0.0212]) for (const y of [-0.0232, 0.0232]) part(box(0.0022, 0.0022, 0.047), alu, x, y, 0); // its edges
  part(tube(0.0095, 0.0095, 0.026), dark, 0.005, 0.004, 0.034, Math.PI / 2); // the camera DRACO
  part(new THREE.TorusGeometry(0.0095, 0.0016, 10, 28), alu, 0.005, 0.004, 0.047);
  part(tube(0.015, 0.015, 0.0018), white, -0.002, 0.0245, 0.002); // the flat antenna
  part(new THREE.TorusGeometry(0.015, 0.0007, 8, 40), alu, -0.002, 0.0256, 0.002, Math.PI / 2);
  part(tube(0.008, 0.0115, 0.012), dark, 0, 0, -0.029, Math.PI / 2); // the ion engine
  for (const x of [-0.018, 0.018]) for (const y of [-0.02, 0.02]) part(new THREE.ConeGeometry(0.0034, 0.008, 14, 1, true), alu, x, y, -0.027, Math.PI / 2);
  part(tube(0.0012, 0.0012, 0.03), alu, -0.012, 0.036, -0.012, 0, 0, 0.4); // a small mast
  for (const side of [-1, 1]) {
    part(tube(0.0016, 0.0016, 0.018), alu, side * 0.03, 0, 0, 0, 0, Math.PI / 2);
    part(box(0.15, 0.0012, 0.044), cells, side * 0.113, 0, 0);
    for (const z of [-0.0228, 0.0228]) part(tube(0.0013, 0.0013, 0.152), white, side * 0.113, 0, z, 0, 0, Math.PI / 2); // the rolled-out booms
    part(tube(0.0028, 0.0028, 0.048), alu, side * 0.1885, 0, 0, Math.PI / 2);
  }
  return probe;
}
const DIDYMOS = { a: 1.6427096, e: 0.3831233, i: 3.413877, om: 72.985824, w: 319.5807, ma: 260.861289, n: 0.46812612, epoch: 2461200.5 }; // JPL
// a point of an orbit in AU (x, z the plane of the planets), at the eccentric anomaly E
function orbitPoint({ a, e, i, om, w }, E, out = new THREE.Vector3()) {
  const x0 = a * (Math.cos(E) - e), y0 = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(w * DEG), sw = Math.sin(w * DEG), cn = Math.cos(om * DEG), sn = Math.sin(om * DEG), ci = Math.cos(i * DEG), si = Math.sin(i * DEG);
  const x1 = x0 * cw - y0 * sw, y1 = x0 * sw + y0 * cw;
  return out.set(x1 * cn - y1 * ci * sn, y1 * si, -(x1 * sn + y1 * ci * cn));
}
// Didymos as one single surface (no stones set on top): the shape of a spinning top with a ridge round the middle, as radar and DART showed
// it, broken ground with boulders, hollows and craters pressed into the mesh itself, lighter on what stands out and darker in the hollows.
// The single stones are drawn freely.
function didymosModel(radius) {
  const random = mulberry(780);
  const hash = (x, y, z, k) => {
    const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 19.19) * 43758.5453;
    return h - Math.floor(h);
  };
  // boulders of one size class: in every cell of a grid there may be one, a rounded, uneven lump
  const stones = (p, cells, share) => {
    const x = p.x * cells, y = p.y * cells, z = p.z * cells;
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    let most = 0;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (let c = -1; c <= 1; c++) {
          const cx = ix + a, cy = iy + b, cz = iz + c;
          if (hash(cx, cy, cz, 0) > share) continue;
          const dx = x - cx - hash(cx, cy, cz, 1), dy = y - cy - hash(cx, cy, cz, 2), dz = z - cz - hash(cx, cy, cz, 3);
          const size = 0.3 + 0.6 * hash(cx, cy, cz, 4) ** 2;
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz) / size;
          if (d < 1) most = Math.max(most, Math.sqrt(1 - d * d) * size);
        }
    return most / cells;
  };
  const holes = Array.from({ length: 12 }, () => ({ at: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), size: 0.12 + random() ** 2 * 0.34 }));
  const geometry = new THREE.SphereGeometry(1, IS_MOBILE ? 200 : 360, IS_MOBILE ? 150 : 270);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const n = new THREE.Vector3(), tint = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(position, i).normalize();
    const ridge = Math.max(0, 1 - Math.abs(n.y) * 1.7) ** 1.6;
    let k = 1 + 0.2 * ridge - 0.12 * n.y * n.y + rough({ x: n.x + 3, y: n.y, z: n.z }, 1.7) * 0.11 + rough(n, 6) * 0.04;
    let hole = 0;
    for (const h of holes) {
      const d = n.distanceTo(h.at) / h.size;
      if (d >= 1.4) continue;
      const dip = h.size * 0.14 * (d < 1 ? d * d - 0.75 : 0.25 * (1 - (d - 1) / 0.4));
      k += dip;
      hole = Math.min(hole, dip);
    }
    const smooth = ridge > 0.6 ? 0.45 : 1; // the ridge is covered with finer rubble
    const rubble = stones(n, 6, 0.45) * 0.55 * smooth + stones(n, 16, 0.6) * 0.6 * smooth + stones(n, 42, 0.7) * 0.7;
    const grit = rough(n, 30) * 0.012 + rough(n, 75) * 0.005;
    k += rubble + grit;
    const light = THREE.MathUtils.clamp(0.82 + rubble * 4.5 + grit * 8 + hole * 4 + rough(n, 3) * 0.3, 0.45, 1.25);
    tint.setRGB(light, light * (0.97 + rough(n, 2.2) * 0.06), light * 0.94).toArray(colors, i * 3);
    position.setXYZ(i, n.x * radius * k, n.y * radius * k * 0.92, n.z * radius * k);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0xb4aca1, ...rockSkin(3), bumpScale: 3, roughness: 0.97, metalness: 0, vertexColors: true }));
}
EXHIBITS.dart = {
  note: "dartNote",
  hideSolar: true,
  label: () => "Didymos · Dimorphos",
  place() {
    const f = planetFrame("Earth");
    const point = f.at.clone().addScaledVector(f.side, 7 * f.r).addScaledVector(f.up, 1.5 * f.r);
    const size = f.r * 0.8;
    const eye = point.clone().addScaledVector(f.side, 2.2 * size).addScaledVector(f.out, -2.4 * size).addScaledVector(f.up, 1.1 * size);
    const from = eye.clone().sub(point);
    eye.copy(from.applyAxisAngle(new THREE.Vector3().crossVectors(from, f.up).normalize(), 20 * DEG).add(point));
    this.at = { sun: f.sun, size };
    return { point, eye };
  },
  build(point, eye) {
    const { sun, size } = this.at;
    const toEye = eye.clone().sub(point);
    const hit = Math.atan2(-toEye.z, toEye.x) - 0.75; // struck on the near side, beside Didymos, where we can see it
    const group = new THREE.Group();
    const crash = new THREE.Group(); // the impact; the other group shows where in space it was
    const where = new THREE.Group();
    const R = 0.39, r = 0.08; // 780 m and 160 m across (NASA): their sizes to scale, their distance not
    const didymos = didymosModel(R), moon = asteroid(r, 11, { squash: 0.8, boulders: 750, lumpy: 0.16 });
    didymos.scale.set(1.06, 1, 0.98); // almost a spinning top
    const circle = (radius) => Array.from({ length: 161 }, (_, i) => new THREE.Vector3(Math.cos((i / 160) * Math.PI * 2) * radius, 0, Math.sin((i / 160) * Math.PI * 2) * radius));
    const line = (points, color, opacity, dashed) => {
      const material = dashed ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: 0.05, gapSize: 0.035 }) : new THREE.LineBasicMaterial({ color, transparent: true, opacity });
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
      if (dashed) l.computeLineDistances();
      return l;
    };
    const OLD = 0.98, NEW = 0.8; // the change drawn far bigger than it was
    const before = line(circle(OLD), 0x9fc4ff, 0.9, true);
    // the new orbit, drawn as a glowing band
    const after = new THREE.Mesh(new THREE.TorusGeometry(NEW, 0.006, 8, 200), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    after.rotation.x = Math.PI / 2;
    const words = (text, color) => {
      const sprite = labelSprite(text, 384);
      sprite.material.color.set(color);
      sprite.userData.always = true;
      return sprite;
    };
    const oldName = words(find4("before: 11 h 55 min", "vorher: 11 h 55 min", "前: 11時間55分", "преди: 11 ч 55 мин"), 0x9fc4ff);
    const newName = words(find4("after: 11 h 23 min", "nachher: 11 h 23 min", "後: 11時間23分", "след: 11 ч 23 мин"), 0xffb347);
    const names = []; // [sprite, where in the group, in which look]
    names.push([oldName, new THREE.Vector3(0, -0.66, 0), false], [newName, new THREE.Vector3(0, -0.82, 0), false]);
    const probe = dartModel();
    // the impact: a white flash, a ball of glowing dust that swells, a ring running out, rocks and fine debris thrown back
    const flash = glowSprite(0xfff6e0, 0.5, 0);
    const random = mulberry(2022);
    const cloud = new THREE.Group();
    for (let i = 0; i < (IS_MOBILE ? 26 : 60); i++) {
      const puff = puffSprite(i, i % 3 > 0);
      puff.userData = { way: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5), speed: 0.1 + random() * 0.3, born: random() * 0.4, turn: random() * 6 };
      cloud.add(puff);
    }
    const shock = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 128), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    const chunk = new THREE.IcosahedronGeometry(1, 0);
    const stone = new THREE.MeshStandardMaterial({ color: 0x8f8374, roughness: 0.95, flatShading: true, emissive: 0x2a1606 });
    const chunks = Array.from({ length: IS_MOBILE ? 30 : 70 }, () => {
      const rock = new THREE.Mesh(chunk, stone);
      rock.scale.setScalar(0.004 + random() ** 3 * 0.018);
      rock.userData = { way: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5), speed: 0.06 + random() * 0.2 };
      return rock;
    });
    const count = IS_MOBILE ? 700 : 2200;
    const spray = new THREE.BufferGeometry();
    spray.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const ejecta = new THREE.Points(spray, new THREE.PointsMaterial({ map: glowTexture(), color: 0xffd8a0, size: size * 0.035, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    ejecta.frustumCulled = false;
    const ways = Array.from({ length: count }, () => ({ spread: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5), speed: 0.04 + random() ** 2 * 0.3 }));
    const light = new THREE.DirectionalLight(0xfff4e0, 3.4);
    light.position.copy(sun).sub(point).normalize();
    light.position.y += 0.4;
    const blast = new THREE.PointLight(0xffa860, 0, 3);
    crash.add(didymos, moon, before, after, probe, flash, cloud, shock, ...chunks, ejecta, light, light.target, blast);
    // ---- where: the orbit of Didymos round the Sun, with the Earth and Mars, to one scale, at today's places
    const day = Date.now() / 86400000 + 2440587.5;
    let M = ((DIDYMOS.ma + DIDYMOS.n * (day - DIDYMOS.epoch)) % 360) * DEG, E = M;
    for (let i = 0; i < 12; i++) E -= (E - DIDYMOS.e * Math.sin(E) - M) / (1 - DIDYMOS.e * Math.cos(E));
    const K = 0.55; // units per AU
    where.scale.setScalar(K);
    where.add(glowSprite(0xffc860, 0.5, 1), glowSprite(0xfff2c0, 0.18, 1));
    where.add(line(circle(1), 0x5a9cff, 0.8), line(circle(1.524), 0xd06a48, 0.7));
    where.add(line(Array.from({ length: 201 }, (_, i) => orbitPoint(DIDYMOS, (i / 200) * Math.PI * 2)), 0xffd27a, 1));
    const earthAt = (100.464 + 0.98564736 * (day - 2451545)) * DEG;
    const mark = (position, color, text) => {
      const dot = glowSprite(color, 0.14, 1);
      dot.position.copy(position);
      const name = words(text, color);
      name.center.set(0.5, -0.4);
      where.add(dot);
      names.push([name, position.clone().multiplyScalar(K), true]);
    };
    mark(orbitPoint(DIDYMOS, E), 0xffd27a, find4("Didymos today", "Didymos heute", "今日のディディモス", "Дидим днес"));
    mark(new THREE.Vector3(Math.cos(earthAt), 0, -Math.sin(earthAt)), 0x7ab6ff, find4("Earth today", "Erde heute", "今日の地球", "Земята днес"));
    where.visible = false;
    group.add(crash, where, new THREE.AmbientLight(0xffffff, 0.12));
    group.position.copy(point);
    group.scale.setScalar(size);
    for (const [name, at] of names) name.position.copy(at).multiplyScalar(size).add(point);
    const texts = find4(["▶ Where is it?", "◀ Back to the impact"], ["▶ Wo ist der Asteroid?", "◀ Zurück zum Einschlag"], ["▶ どこにある？", "◀ 衝突にもどる"], ["▶ Къде се намира?", "◀ Обратно към удара"]);
    const show = (far) => {
      group.userData.far = far;
      group.userData.start = null;
      const b = document.getElementById("exhibit-button");
      if (b) b.textContent = texts[far ? 1 : 0];
    };
    group.userData = { crash, where, didymos, moon, after, probe, flash, cloud, shock, chunks, ejecta, ways, blast, newName, near: size * 0.02, start: null, far: false, hit, OLD, NEW, button: { text: texts[0], press: () => show(!group.userData.far) }, names, extraMarks: names.map((n) => n[0]) };
    group.userData.stage = (id) => show(id === "dartwhere");
    return group;
  },
  step(model, t, now) {
    const d = model.userData;
    d.crash.visible = !d.far;
    d.where.visible = d.far;
    for (const [name, , far] of d.names) name.visible = far === d.far;
    // the film begins when we are there, not on the way (or the crash is over on arrival): the hit comes three seconds after arriving
    if (d.start === null && !flight && !pathJump && t > 0) d.start = now - (DART_HIT - 3);
    const f = REDUCED_MOTION ? DART_HIT + 2 : d.start === null ? DART_HIT - 3 : (now - d.start) % DART_FILM;
    const after = f - DART_HIT;
    const { hit, OLD, NEW } = d;
    // Dimorphos goes round; after the hit on a tighter, faster orbit
    const angle = after < 0 ? hit + after * 0.42 : hit + after * 0.55;
    const radius = OLD - (OLD - NEW) * THREE.MathUtils.smoothstep(after, 0, 3);
    d.moon.position.set(Math.cos(angle) * radius, 0, -Math.sin(angle) * radius);
    d.didymos.rotation.y = now * 0.25;
    d.after.material.opacity = THREE.MathUtils.smoothstep(after, 1, 3);
    d.newName.material.opacity = THREE.MathUtils.smoothstep(after, 1, 3);
    const target = new THREE.Vector3(Math.cos(hit) * OLD, 0, -Math.sin(hit) * OLD);
    const forward = new THREE.Vector3(Math.sin(hit), 0, Math.cos(hit)); // the way the moon moves there; the probe comes head on
    d.probe.visible = after < 0 && f > 0.4;
    // ahead of the moving moon, closing in: it touches the surface exactly when the flash begins
    d.probe.position.copy(d.moon.position).addScaledVector(forward, 0.085 - after * 0.5);
    d.probe.position.y -= after * 0.05;
    d.probe.lookAt(d.crash.localToWorld(d.moon.position.clone()));
    d.probe.rotateZ(0.35);
    const spot = target.clone().addScaledVector(forward, 0.082);
    d.flash.visible = after > 0 && after < 1.4;
    d.flash.position.copy(spot);
    d.flash.scale.setScalar(0.25 + Math.min(1, after * 4) * 0.8);
    d.flash.material.opacity = Math.max(0, 1 - after / 1.4);
    d.blast.position.copy(spot);
    d.blast.intensity = after > 0 ? 1.4 * Math.exp(-after * 2.5) : 0;
    for (const puff of d.cloud.children) {
      const { way, speed, born, turn } = puff.userData;
      const a = after - born * 0.5;
      puff.visible = a > 0 && a < 4.5;
      if (!puff.visible) continue;
      puff.position.copy(spot).addScaledVector(way, speed * Math.sqrt(a)).addScaledVector(forward, speed * 0.25 * Math.sqrt(a));
      puff.scale.setScalar(0.07 + 0.2 * Math.sqrt(a) * speed * 2);
      puff.material.rotation = turn;
      puff.material.color.setHSL(0.11 - Math.min(0.07, a * 0.04), 0.9 - Math.min(0.6, a * 0.25), Math.max(0.42, 0.9 - a * 0.35));
      puff.material.opacity = 0.7 * (1 - a / 4.5) ** 1.5;
    }
    d.shock.visible = after > 0 && after < 1.6;
    d.shock.position.copy(spot);
    d.shock.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), forward);
    d.shock.scale.setScalar(0.05 + after * 0.3);
    d.shock.material.opacity = Math.max(0, 0.3 * (1 - after / 1.6));
    for (const rock of d.chunks) {
      rock.visible = after > 0 && after < 8;
      if (!rock.visible) continue;
      const { way, speed } = rock.userData;
      rock.position.copy(spot).addScaledVector(way, speed * after * 0.8).addScaledVector(forward, speed * after * 0.55);
      rock.rotation.set(after * way.x * 9, after * way.y * 9, 0);
    }
    d.ejecta.visible = after > 0;
    if (!d.ejecta.visible) return;
    const p = d.ejecta.geometry.attributes.position;
    d.ways.forEach(({ spread, speed }, i) => {
      const out = speed * Math.min(after, 9) ** 0.8;
      p.setXYZ(i, target.x + (forward.x + spread.x * 0.9) * out, target.y + spread.y * 0.9 * out, target.z + (forward.z + spread.z * 0.9) * out);
    });
    p.needsUpdate = true;
    d.ejecta.material.opacity = 0.9 * (1 - THREE.MathUtils.smoothstep(after, 5, 10));
  },
};
// ---- 'Oumuamua: its real path past the Sun, from the elements of JPL's Small-Body Database (1I): e, q (AU), i, node, w (degrees)
const OUMUAMUA = { e: 1.2, q: 0.256, i: 123, om: 24.6, w: 242, tp: 2458006.007, n: 0.687 }; // n: degrees a day
// the true anomaly so many days after the closest pass
function oumuamuaAnomaly(days) {
  const { e, n } = OUMUAMUA;
  const M = n * DEG * days;
  let H = Math.asinh(M / e);
  for (let i = 0; i < 20; i++) H -= (e * Math.sinh(H) - H - M) / (e * Math.cosh(H) - 1);
  return 2 * Math.atan(Math.sqrt((e + 1) / (e - 1)) * Math.tanh(H / 2));
}
// the point of the path at the true anomaly nu (radians), in AU; the plane of the planets is x, z
function oumuamuaAt(nu, out = new THREE.Vector3()) {
  const { e, q, i, om, w } = OUMUAMUA;
  const r = (q * (1 + e)) / (1 + e * Math.cos(nu));
  const u = w * DEG + nu, node = om * DEG, tilt = i * DEG;
  const x = r * (Math.cos(node) * Math.cos(u) - Math.sin(node) * Math.sin(u) * Math.cos(tilt));
  const y = r * (Math.sin(node) * Math.cos(u) + Math.cos(node) * Math.sin(u) * Math.cos(tilt));
  const z = r * Math.sin(u) * Math.sin(tilt);
  return out.set(x, z, -y);
}
// an old reddish surface (its colour: NASA), the pattern taken from the place on the body itself so that nothing is smeared: patches of
// darker and lighter red, pits and grain, with the light catching them
function reddishRock() {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.08 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = "varying vec3 vRock;\n" + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vRock = position;
      #ifdef USE_INSTANCING
        vRock = (instanceMatrix * vec4(position, 1.0)).xyz;
      #endif`);
    shader.fragmentShader = `varying vec3 vRock;
      ${NOISE_GLSL}
      float rockHeight(vec3 p) {
        float pits = smoothstep(0.62, 0.8, noise(p * 26.0));
        return fbm(p * 11.0) * 0.6 + noise(p * 70.0) * 0.18 + noise(p * 170.0) * 0.08 - pits * 0.3;
      }
    ` + shader.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        float patches = fbm(vRock * 4.5);
        vec3 rust = mix(vec3(0.11, 0.045, 0.028), vec3(0.42, 0.17, 0.08), smoothstep(0.3, 0.62, patches));
        rust = mix(rust, vec3(0.62, 0.36, 0.22), smoothstep(0.62, 0.78, fbm(vRock * 13.0 + 4.0)));
        diffuseColor.rgb *= rust * (0.55 + 0.9 * rockHeight(vRock));`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        float h = rockHeight(vRock);
        vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
        vec3 r1 = cross(dy, normal), r2 = cross(normal, dx);
        float det = dot(dx, r1);
        vec3 slope = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
        normal = normalize(abs(det) * normal - slope * 0.035);`);
  };
  return material;
}
// A veil that dims the stars behind a drawing. It goes with the camera, comes softly while the picture asks for it (a call every frame)
// and goes softly once it no longer does, also while the camera is already on its way to the next place.
let veil = null;
function skyVeil(most = 0.95, seconds = 2.2) {
  if (!veil) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(8, 24, 16), new THREE.MeshBasicMaterial({ color: 0x04060e, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false }));
    mesh.renderOrder = 1;
    mesh.frustumCulled = false;
    veil = { mesh, asked: 0 };
    scene.add(mesh);
    let last = performance.now();
    const tick = (now) => {
      const wanted = now - veil.asked < 200;
      mesh.material.opacity = THREE.MathUtils.clamp(mesh.material.opacity + ((wanted ? 1 : -1) * (now - last)) / (veil.seconds * 1000), 0, veil.most);
      last = now;
      mesh.position.copy(camera.position);
      // the sky picture still shimmers through a veil that is all but black: there it is switched off, and on again as the veil lifts
      skyHidden = mesh.material.opacity > 0.985;
      milkyWay.visible = skyWanted && skyReady && !skyHidden;
      if (!wanted && mesh.material.opacity === 0) {
        scene.remove(mesh);
        veil = null;
      } else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  Object.assign(veil, { asked: performance.now(), most, seconds });
}
EXHIBITS.oumuamua = {
  note: "oumuamuaNote",
  hideSolar: true, // its own drawing of the Sun and the orbits, to one scale
  label: () => "1I/ʻOumuamua",
  place() {
    const f = planetFrame("Earth");
    const point = f.sun.clone().add(new THREE.Vector3(0, 9, 0)); // well above the map, clear of its Sun
    const size = 0.5;
    const eye = point.clone().add(new THREE.Vector3(0.5, 1.5, 3.1).multiplyScalar(size));
    this.at = { size };
    return { point, eye };
  },
  build(point, eye) {
    const { size } = this.at;
    const group = new THREE.Group();
    const system = new THREE.Group(); // one unit is one astronomical unit, scaled to fit
    system.scale.setScalar(0.62);
    const line = (points, color, opacity) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    system.add(glowSprite(0xffc860, 0.36, 1), glowSprite(0xfff2c0, 0.13, 1));
    // the orbits of the Earth and Mars as circles of their mean distance (the inner two would only crowd the picture)
    for (const [au, color] of [[1, 0x5a9cff], [1.52, 0xd06a48]]) {
      system.add(line(Array.from({ length: 129 }, (_, k) => new THREE.Vector3(Math.cos((k / 128) * Math.PI * 2) * au, 0, Math.sin((k / 128) * Math.PI * 2) * au)), color, 0.35));
    }
    const end = Math.acos(-1 / OUMUAMUA.e) * 0.9; // out to about 3 AU
    const path = new THREE.CatmullRomCurve3(Array.from({ length: 200 }, (_, k) => oumuamuaAt(-end + (2 * end * k) / 199)));
    system.add(new THREE.Mesh(new THREE.TubeGeometry(path, 300, 0.022, 8), new THREE.MeshBasicMaterial({ color: 0xff8a70 })));
    const dot = glowSprite(0xffd8cc, 0.3, 1);
    system.add(dot);
    const names = []; // [sprite, where in the group, in the close view]
    const name = (text, color, at, close = false) => {
      const sprite = labelSprite(text, 384);
      sprite.material.color.set(color);
      sprite.userData.always = true;
      names.push([sprite, at, close]);
      return sprite;
    };
    // the planets where they were on the day of the closest pass (mean longitudes, good to a few degrees)
    const days = OUMUAMUA.tp - 2451545;
    for (const [au, start, rate, color, text] of [
      [1, 100.46, 0.98565, 0x7ab6ff, find4("Earth", "Erde", "地球", "Земя")],
      [1.52, 355.45, 0.52403, 0xe07a58, "Mars"],
    ]) {
      const a = (start + rate * days) * DEG;
      const planet = glowSprite(color, 0.14, 1);
      planet.position.set(Math.cos(a) * au, 0, -Math.sin(a) * au);
      system.add(planet);
      name(text, color, planet.position.clone().multiplyScalar(0.62));
    }
    const mark = (days, text) => {
      const at = oumuamuaAt(oumuamuaAnomaly(days));
      const pin = glowSprite(0xffffff, 0.07, 1);
      pin.position.copy(at);
      system.add(pin);
      const top = new THREE.Vector3(days ? 0.4 : -0.35, days ? 0.27 : 0.41, 0); // in the group
      system.add(line([at, top.clone().divideScalar(0.62)], 0xffffff, 0.35));
      name(text, 0xffffff, top);
    };
    mark(40, find4("found: 19 Oct 2017", "entdeckt: 19.10.2017", "発見: 2017/10/19", "открит: 19.10.2017"));
    name(find4("from near Vega", "aus Richtung Wega", "ベガの方向から", "откъм Вега"), 0xff8a70, oumuamuaAt(-end * 0.93).multiplyScalar(0.62));
    name(find4("towards Pegasus", "Richtung Pegasus", "ペガスス座へ", "към Пегас"), 0xff8a70, oumuamuaAt(end * 0.93).multiplyScalar(0.62));
    // the date and the speed, going along with it
    const readout = document.createElement("canvas");
    readout.width = 384;
    readout.height = 32;
    const live = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(readout), sizeAttenuation: false, depthTest: false, transparent: true }));
    live.scale.set(0.48, 0.04, 1);
    names.push([live, new THREE.Vector3(0, -0.95, 0), false]);
    // close by: how its light went up and down as it turned (a sketch of the tenfold change), and its length
    const curve = document.createElement("canvas");
    curve.width = 512;
    curve.height = 128;
    const graph = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(curve), transparent: true, depthTest: false }));
    graph.scale.set(1.35, 0.3375, 1);
    graph.position.set(0, 0.47, 0);
    // the body from close by: long and narrow (about 10 to 1, NASA), reddish; its shape is read from its changing brightness
    const body = new THREE.Group();
    const rock = asteroid(0.16, 29, { boulders: 0, craters: 22, lumpy: 0.2, stretch: new THREE.Vector3(4, 0.42, 0.48) });
    const skin = reddishRock();
    rock.traverse((o) => o.isMesh && (o.material = skin));
    rock.scale.setScalar(1.18);
    body.add(rock);
    const bar = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints([[-0.66, -0.4], [0.66, -0.4], [-0.66, -0.36], [-0.66, -0.44], [0.66, -0.36], [0.66, -0.44]].map(([x, y]) => new THREE.Vector3(x, y, 0))),
      new THREE.LineBasicMaterial({ color: 0xaebbe0 })
    );
    name(find4("up to about 400 m", "bis etwa 400 m", "最大約400 m", "до около 400 м"), 0xaebbe0, new THREE.Vector3(0, -0.66, 0), true);
    body.add(bar, graph);
    const light = new THREE.DirectionalLight(0xfff4e0, 3.2);
    light.position.set(-0.6, 0.5, 0.8);
    body.add(light, light.target);
    body.visible = false;
    // a quiet dark sky around the drawing (skyVeil): against the thousands of stars the path and the names were hard to read
    group.add(system, body, new THREE.AmbientLight(0xffffff, 0.1));
    for (const part of [system, body]) part.traverse((o) => (o.renderOrder = 2)); // drawn after the veil, so not darkened by it
    for (const [sprite] of names) sprite.renderOrder = 3;
    group.position.copy(point);
    group.scale.setScalar(size);
    const words = find4(["▶ See it close up", "◀ Back to the path"], ["▶ Aus der Nähe ansehen", "◀ Zurück zur Bahn"], ["▶ 近くで見る", "◀ 軌道にもどる"], ["▶ Отблизо", "◀ Обратно към пътя"]);
    const button = toggleButton(group, words[0], words[1]);
    for (const [sprite, at] of names) sprite.position.copy(at).multiplyScalar(size).add(point);
    const lightName = find4("Brightness (sketch), turns in 7.3 h", "Helligkeit (Skizze), Drehung 7,3 h", "明るさ（模式図）、1回転7.3時間", "Яркост (скица), завъртане за 7,3 ч");
    group.userData = { system, body, rock, shown: 0, dot, end, button, on: null, off: null, near: size * 0.02, names, extraMarks: names.map((n) => n[0]), readout, live, curve, graph, lightName, drawn: -1 };
    group.userData.stage = (id) => setToggle(group, id === "oumuamuaclose");
    return group;
  },
  step(model, t, now) {
    const d = model.userData;
    const close = d.on !== null && d.off === null;
    d.system.visible = !close;
    d.body.visible = close;
    const arrived = !flight && !pathJump && t > 0;
    if (arrived) skyVeil();
    // no words on the way: they come in once we are there, and then stay (the camera's later moves do not take them away)
    d.there ||= arrived;
    d.shown = THREE.MathUtils.clamp(d.shown + (d.there ? 0.015 : 0), 0, 1);
    const words = [...d.names.map((n) => n[0]), ...(exhibit?.model === model ? exhibit.marks.filter((m) => m.isSprite) : [])];
    for (const sprite of words) {
      sprite.userData.veil = d.shown;
      sprite.material.opacity = d.shown; // the ones the map does not manage
    }
    for (const sprite of words) sprite.visible = d.shown > 0;
    for (const [sprite, , inClose] of d.names) sprite.visible = d.shown > 0 && inClose === close;
    // along its path again and again, in its own time: 200 days from 100 before the closest pass, so it races past the Sun
    const days = REDUCED_MOTION ? 20 : ((t % 20) / 20) * 200 - 100;
    oumuamuaAt(oumuamuaAnomaly(days), d.dot.position);
    d.rock.rotation.set(0.25 * Math.sin(now * 0.37), now * 0.5, 0.35 * Math.sin(now * 0.23)); // tumbling
    const tick = Math.floor(now * 12);
    if (tick === d.drawn) return;
    d.drawn = tick;
    if (!close) {
      const au = d.dot.position.length();
      const speed = 29.78 * Math.sqrt(2 / au + (OUMUAMUA.e - 1) / OUMUAMUA.q); // km/s, from the orbit
      const date = new Date((OUMUAMUA.tp + days - 2440587.5) * 86400000).toLocaleDateString(lang, { day: "numeric", month: "short", year: "numeric" });
      const g = d.readout.getContext("2d");
      g.clearRect(0, 0, 384, 32);
      g.font = "600 21px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillStyle = "#ffd0c4";
      g.fillText(`${date} · ${fmt(speed, 0)} km/s`, 192, 22);
      d.live.material.map.needsUpdate = true;
      return;
    }
    const g = d.curve.getContext("2d");
    g.clearRect(0, 0, 512, 128);
    g.fillStyle = "rgba(8, 14, 34, 0.72)";
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = "#aebbe0";
    g.font = "20px system-ui, sans-serif";
    g.fillText(d.lightName, 12, 24);
    g.strokeStyle = "#ffb098";
    g.lineWidth = 3;
    g.beginPath();
    for (let x = 0; x <= 488; x += 4) {
      const turn = now * 0.5 - (488 - x) / 60;
      const y = 112 - (0.1 + 0.9 * Math.abs(Math.cos(turn)) ** 1.5) * 72; // bright with the long side towards us
      if (x === 0) g.moveTo(12, y);
      else g.lineTo(12 + x, y);
    }
    g.stroke();
    d.graph.material.map.needsUpdate = true;
  },
};
// ---- Titan: from outside into the haze, down through it over rivers and a lake, and the landing of Huygens
// the ground of the descent, made in the shader: hills, winding channels with side arms, a lake with moving ripples, haze to the horizon
const TITAN_GROUND_GLSL = `
  uniform float uTime;
  varying vec2 vXZ;
  float channel(vec2 p) {
    vec2 w = p + vec2(fbm(vec3(p * 1.3, 2.0)), fbm(vec3(p * 1.3, 7.0))) * 0.9;
    float main = 1.0 - smoothstep(0.012, 0.05, abs(fbm(vec3(w * 0.75, 4.0)) - 0.5));
    float side = (1.0 - smoothstep(0.006, 0.026, abs(fbm(vec3(w * 2.1, 9.0)) - 0.5))) * smoothstep(0.62, 0.38, abs(fbm(vec3(w * 0.75, 4.0)) - 0.5) * 6.0);
    return max(main, side * 0.85);
  }
  float lake(vec2 p) {
    float d = length((p - vec2(-1.7, -1.5)) * vec2(1.0, 1.35)) + (fbm(vec3(p * 2.2, 11.0)) - 0.5) * 1.5;
    return 1.0 - smoothstep(0.92, 1.0, d);
  }
  float height(vec2 p) {
    float flatten = smoothstep(0.4, 1.35, length(p)); // level where the probe comes down
    float h = (fbm(vec3(p * 0.9, 1.0)) - 0.5) * 0.75 + (fbm(vec3(p * 4.0, 3.0)) - 0.5) * 0.09;
    h = (h - channel(p) * 0.07) * flatten;
    return mix(h, -0.06, lake(p));
  }`;
// The ground's picture is worked out once, into two textures (the whole land, and the landing place more finely): detail that would be
// far too dear to work out anew in every frame. In them: the colour already lit and shaded, and in the fourth channel where liquid is.
const TITAN_DETAIL_GLSL = `
  vec2 spot(vec2 c) { return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); }
  // rounded stones scattered on a grid: x how high, y a number of its own for each
  vec2 pebbles(vec2 p) {
    vec2 i = floor(p), f = fract(p), best = vec2(0.0);
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
      vec2 g = vec2(float(a), float(b)), r = spot(i + g);
      float size = 0.12 + 0.42 * r.y * r.y;
      vec2 d = g + r - f;
      float h = sqrt(max(1.0 - dot(d, d) / (size * size), 0.0)) * size;
      if (h > best.x) best = vec2(h, r.x);
    }
    return best;
  }
  float ridged(vec2 p) { float v = 1.0 - abs(2.0 * fbm(vec3(p, 13.0)) - 1.0); return v * v * v; }
  float fine(vec2 p) {
    float level = height(p);
    float high = smoothstep(0.0, 0.16, level), dry = 1.0 - max(lake(p), channel(p) * smoothstep(0.4, 1.0, length(p)));
    float close = 1.0 - smoothstep(0.6, 1.3, length(p));
    float h = level;
    h += (ridged(p * 2.6) * 0.07 + ridged(p * 7.0) * 0.022) * high * dry;           // crests and gullies of the ice hills
    h += (fbm(vec3(p * 22.0, 5.0)) - 0.5) * 0.016 * dry;
    vec2 wobble = vec2(noise(vec3(p * 45.0, 3.0)), noise(vec3(p * 45.0, 7.0))) - 0.5;
    float stony = smoothstep(0.35, 0.6, fbm(vec3(p * 3.2, 21.0)));
    h += (pebbles(p * 13.0 + wobble * 0.35).x / 13.0 * 0.38 * stony + pebbles(p * 37.0 + wobble).x / 37.0 * 0.5) * dry * mix(0.45, 1.0, close);
    h += (noise(vec3(p * 160.0, 1.0)) - 0.5) * 0.003 * dry;
    return h;
  }`;
let titanBaked;
function titanTextures() {
  if (titanBaked) return titanBaked;
  const vertexShader = "uniform float uSize; varying vec2 vXZ, vUv; void main() { vUv = uv; vXZ = (uv - 0.5) * uSize; vXZ.y = -vXZ.y; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  // first pass: the shape (fine height, liquid, plain height), once per point
  const shape = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSize: { value: 11 } },
    vertexShader,
    fragmentShader: `${NOISE_GLSL}${TITAN_GROUND_GLSL}${TITAN_DETAIL_GLSL}
      void main() { vec2 p = vXZ; gl_FragColor = vec4(fine(p), max(lake(p), channel(p) * smoothstep(0.4, 1.0, length(p))), height(p), 1.0); }`,
  });
  // second pass: colour and light, reading the shape from the first
  const paint = new THREE.ShaderMaterial({
    uniforms: { uSize: { value: 11 }, uShape: { value: null }, uPixel: { value: 0 } },
    vertexShader,
    fragmentShader: `uniform float uSize, uPixel; uniform sampler2D uShape; varying vec2 vXZ, vUv; ${NOISE_GLSL}${TITAN_DETAIL_GLSL.split("float ridged")[0]}
      vec4 at(vec2 d) { return texture2D(uShape, vUv + vec2(d.x, -d.y) / uSize); }
      void main() {
        vec2 p = vXZ;
        float e = max(0.006, uSize * uPixel);
        vec4 here = at(vec2(0.0));
        float wet = here.g, level = here.b;
        vec3 n = normalize(vec3(here.r - at(vec2(e, 0.0)).r, e, here.r - at(vec2(0.0, e)).r));
        vec4 east = at(vec2(0.07, 0.0)), west = at(vec2(-0.07, 0.0)), north = at(vec2(0.0, 0.07)), south = at(vec2(0.0, -0.07));
        float shore = max(max(east.g, west.g), max(north.g, south.g));
        // damp dark sand below, paler water ice higher up, streaks of dark grains
        vec3 col = mix(vec3(0.27, 0.16, 0.075), vec3(0.55, 0.37, 0.18), smoothstep(0.32, 0.68, fbm(vec3(p * 2.4, 6.0))));
        col = mix(col, vec3(0.78, 0.6, 0.37), smoothstep(0.05, 0.27, level));
        col = mix(col, vec3(0.17, 0.095, 0.045), smoothstep(0.52, 0.68, fbm(vec3(p.x * 1.1 + p.y * 0.4, p.y * 7.0 - p.x * 2.0, 15.0))) * 0.6 * (1.0 - smoothstep(0.02, 0.12, level)));
        vec2 wobble = vec2(noise(vec3(p * 45.0, 3.0)), noise(vec3(p * 45.0, 7.0))) - 0.5; // so that no stone is a perfect circle
        vec2 big = pebbles(p * 13.0 + wobble * 0.35), small = pebbles(p * 37.0 + wobble);
        float stony = smoothstep(0.35, 0.6, fbm(vec3(p * 3.2, 21.0))); // they lie in patches
        col = mix(col, mix(vec3(0.28, 0.19, 0.11), vec3(0.6, 0.46, 0.3), big.y), smoothstep(0.0, 0.07, big.x) * 0.6 * stony);
        col = mix(col, mix(vec3(0.2, 0.125, 0.07), vec3(0.58, 0.43, 0.27), small.y), smoothstep(0.0, 0.1, small.x) * 0.5);
        col *= 0.86 + 0.28 * noise(vec3(p * 95.0, 2.0));
        col *= 0.9 + 0.2 * fbm(vec3(p * 31.0, 8.0));
        col *= 1.0 - 0.42 * clamp(shore - wet, 0.0, 1.0);
        // a low Sun behind the haze: soft light from one side, soft shadows, hollows darker
        vec3 sun = normalize(vec3(-0.6, 0.42, -0.35));
        float shade = 0.0;
        for (int k = 1; k <= 5; k++) {
          float d = 0.025 * float(k * k);
          shade = max(shade, clamp((at(normalize(sun.xz) * d).b - level - d * 0.5) * 22.0, 0.0, 1.0));
        }
        float hollow = clamp((east.b + west.b + north.b + south.b - 4.0 * level) * 12.0, 0.0, 0.4);
        col *= (0.48 + 1.0 * max(dot(n, sun), 0.0) * (1.0 - 0.7 * shade) + 0.12 * n.y) * (1.0 - hollow);
        gl_FragColor = vec4(col, wet);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shape);
  quad.frustumCulled = false;
  const flat = new THREE.Scene();
  flat.add(quad);
  const view = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const before = renderer.getRenderTarget();
  const draw = (material, target) => {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(flat, view);
    return target.texture;
  };
  const bake = (size, pixels) => {
    shape.uniforms.uSize.value = paint.uniforms.uSize.value = size;
    const raw = new THREE.WebGLRenderTarget(pixels, pixels, { type: THREE.HalfFloatType, depthBuffer: false });
    paint.uniforms.uShape.value = draw(shape, raw);
    paint.uniforms.uPixel.value = 1 / pixels;
    const target = new THREE.WebGLRenderTarget(pixels, pixels, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
    target.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return { colour: draw(paint, target), shape: raw };
  };
  const whole = bake(11, IS_MOBILE ? 1024 : 2048), middle = bake(2.8, IS_MOBILE ? 768 : 1536);
  renderer.setRenderTarget(before);
  middle.shape.dispose();
  shape.dispose();
  paint.dispose();
  quad.geometry.dispose();
  titanBaked = { whole: whole.colour, middle: middle.colour, shape: whole.shape.texture };
  return titanBaked;
}
function titanGround() {
  const segments = IS_MOBILE ? 150 : 300;
  const geometry = new THREE.PlaneGeometry(11, 11, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  const { whole, middle, shape } = titanTextures();
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOn: { value: 1 }, uWhole: { value: whole }, uMiddle: { value: middle }, uShape: { value: shape } },
    vertexShader: `uniform sampler2D uShape; varying vec2 vXZ;
      void main() {
        vXZ = position.xz;
        float h = texture2D(uShape, vec2(position.x, -position.z) / 11.0 + 0.5).b;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, h, position.z, 1.0);
      }`,
    fragmentShader: `uniform float uTime, uOn; uniform sampler2D uWhole, uMiddle; varying vec2 vXZ; ${NOISE_GLSL}
      void main() {
        vec2 p = vXZ;
        vec2 flip = vec2(p.x, -p.y);
        vec4 baked = mix(texture2D(uMiddle, flip / 2.8 + 0.5), texture2D(uWhole, flip / 11.0 + 0.5), smoothstep(1.0, 1.35, max(abs(p.x), abs(p.y))));
        vec3 col = baked.rgb;
        // the liquid: dark, mirroring the orange sky, its ripples moving
        vec3 sun = normalize(vec3(-0.6, 0.45, -0.35));
        vec2 flow = p * 14.0 + vec2(uTime * 0.7, uTime * 0.45);
        vec3 ripple = normalize(vec3((noise(vec3(flow, 1.0)) - 0.5) * 0.5, 1.0, (noise(vec3(flow, 8.0)) - 0.5) * 0.5));
        vec3 view = normalize(vec3(0.0, 0.5, 1.0));
        float glint = pow(max(dot(reflect(-sun, ripple), view), 0.0), 14.0);
        vec3 liquid = mix(vec3(0.045, 0.028, 0.022), vec3(0.36, 0.22, 0.12), pow(1.0 - ripple.y * 0.92, 0.5)) + vec3(1.0, 0.72, 0.4) * glint * 0.85;
        col = mix(col, liquid, smoothstep(0.25, 0.75, baked.a));
        float far = smoothstep(2.2, 5.4, length(p));
        col = mix(col, vec3(0.55, 0.34, 0.14), far);
        gl_FragColor = vec4(col, (1.0 - smoothstep(5.0, 5.5, length(p))) * uOn);
      }`,
    transparent: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
// what the surfaces of the landing mirror: Titan's own light, a bright orange haze above, a soft glow where the Sun is, dark ground below
let titanSkyLight;
function titanEnv() {
  if (titanSkyLight) return titanSkyLight;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, 256);
  for (const [at, color] of [[0, "#8a5a30"], [0.3, "#d59a58"], [0.49, "#f0c488"], [0.52, "#5a3a20"], [1, "#1c1008"]]) sky.addColorStop(at, color);
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 256);
  const sun = g.createRadialGradient(150, 62, 0, 150, 62, 75);
  sun.addColorStop(0, "rgba(255,240,205,1)");
  sun.addColorStop(1, "rgba(255,200,130,0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, 512, 256);
  const map = new THREE.CanvasTexture(c);
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  titanSkyLight = pmrem.fromEquirectangular(map).texture;
  pmrem.dispose();
  map.dispose();
  return titanSkyLight;
}
// grain, blotches and a fine relief on a material, taken from the place on the body (nothing is stretched)
function grainy(material, scale, blotch, bump) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: new THREE.Vector3(scale, blotch, bump) };
    shader.vertexShader = "varying vec3 vGrain;\n" + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vGrain = position;
      #ifdef USE_INSTANCING
        vGrain = (instanceMatrix * vec4(position, 1.0)).xyz;
      #endif`);
    shader.fragmentShader = `uniform vec3 uGrain; varying vec3 vGrain;
      ${NOISE_GLSL}
      float grainHeight(vec3 p) { return fbm(p) * 0.7 + noise(p * 5.0) * 0.3; }
    ` + shader.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        float tone = grainHeight(vGrain * uGrain.x);
        diffuseColor.rgb *= 1.0 + (tone - 0.5) * uGrain.y;`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (0.5 - tone) * 0.3 * uGrain.y, 0.08, 1.0);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
        vec3 r1 = cross(dy, normal), r2 = cross(normal, dx);
        float det = dot(dx, r1);
        vec3 slope = sign(det) * (dFdx(tone) * r1 + dFdy(tone) * r2);
        normal = normalize(abs(det) * normal - slope * uGrain.z);`);
  };
  material.customProgramCacheKey = () => "grain";
  return material;
}
// Huygens' lander after ESA's and NASA's pictures of it, simplified: a flat round body with a metal rim and crinkled gold foil,
// instruments on the deck, vanes under it, antennas; above it the parachute of orange and white cloth
function huygensModel() {
  const env = titanEnv();
  const random = mulberry(1997);
  const metal = (o, grain) => grainy(new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: 1.25, ...o }), ...grain);
  const alu = metal({ color: 0xb9bcc0, metalness: 0.95, roughness: 0.34 }, [30, 0.14, 0.0003]);
  const white = metal({ color: 0xd9d4c8, metalness: 0.05, roughness: 0.6 }, [24, 0.14, 0.0003]);
  const dark = metal({ color: 0x77726a, metalness: 0.8, roughness: 0.46 }, [22, 0.22, 0.0005]);
  const gold = metal({ color: 0xf0bc55, metalness: 1, roughness: 0.24, flatShading: true, envMapIntensity: 2.1 }, [24, 0.14, 0.0008]);
  const probe = new THREE.Group();
  const part = (geometry, material, x = 0, y = 0, z = 0, rx = 0, rz = 0, to = probe) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, 0, rz);
    to.add(mesh);
    return mesh;
  };
  const tube = (r1, r2, h, n = 64) => new THREE.CylinderGeometry(r1, r2, h, n);
  // foil is never smooth: every point of it pushed a little in or out, the same for points that meet
  const crinkle = (geometry, amount) => {
    const p = geometry.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + rough({ x: v.x * 40, y: v.y * 40, z: v.z * 40 }, 1.1) * amount;
      p.setXYZ(i, v.x * k, v.y, v.z * k);
    }
    geometry.computeVertexNormals();
    return geometry;
  };
  part(crinkle(new THREE.CylinderGeometry(0.13, 0.085, 0.05, 56, 7), 0.07), gold); // the underside
  part(tube(0.136, 0.136, 0.012), alu, 0, 0.03); // the rim
  part(new THREE.TorusGeometry(0.133, 0.0045, 10, 96), alu, 0, 0.038, 0, Math.PI / 2);
  part(tube(0.126, 0.126, 0.008), dark, 0, 0.039); // the deck
  for (const r of [0.05, 0.092]) part(new THREE.TorusGeometry(r, 0.0016, 6, 80), alu, 0, 0.044, 0, Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    part(new THREE.BoxGeometry(0.076, 0.002, 0.003), alu, Math.cos(a) * 0.088, 0.044, Math.sin(a) * 0.088).rotation.y = -a; // struts
  }
  part(crinkle(new THREE.CylinderGeometry(0.034, 0.045, 0.034, 28, 4), 0.1), gold, -0.045, 0.058, 0.02);
  part(tube(0.036, 0.036, 0.004, 32), alu, -0.045, 0.077, 0.02);
  part(new THREE.BoxGeometry(0.05, 0.026, 0.04), white, 0.045, 0.055, 0.035);
  part(crinkle(new THREE.BoxGeometry(0.035, 0.036, 0.035, 5, 5, 5), 0.12), gold, 0.025, 0.06, -0.055);
  part(tube(0.024, 0.024, 0.014, 32), white, -0.02, 0.05, -0.06);
  part(new THREE.SphereGeometry(0.017, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), white, -0.02, 0.056, -0.06);
  part(tube(0.0022, 0.0022, 0.12, 8), alu, 0.085, 0.09, -0.02, 0, -0.35);
  part(new THREE.SphereGeometry(0.008, 16, 12), white, 0.106, 0.147, -0.02);
  part(tube(0.0018, 0.0018, 0.09, 8), alu, -0.095, 0.075, -0.03, 0, 0.5);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    part(new THREE.SphereGeometry(0.0032, 8, 6), alu, Math.cos(a) * 0.1285, 0.044, Math.sin(a) * 0.1285); // the bolts of the rim
    if (i % 3 === 0) part(new THREE.BoxGeometry(0.03, 0.02, 0.003), alu, Math.cos(a) * 0.1, -0.026, Math.sin(a) * 0.1).rotation.y = -a; // vanes
  }
  // the parachute: woven cloth with seams; each strip bellies out between its lines, and on the ground it lies in folds
  const weave = document.createElement("canvas");
  weave.width = weave.height = 128;
  const g = weave.getContext("2d");
  g.fillStyle = "#e8e8e8";
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 3) {
    g.fillStyle = `rgba(0,0,0,${0.05 + random() * 0.08})`;
    g.fillRect(i, 0, 1, 128);
    g.fillRect(0, i, 128, 1);
  }
  for (let i = 0; i < 50; i++) {
    g.strokeStyle = random() < 0.5 ? `rgba(255,255,255,${random() * 0.5})` : `rgba(0,0,0,${random() * 0.2})`;
    g.lineWidth = 1 + random() * 3;
    g.beginPath();
    const x = random() * 128, y = random() * 128;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (random() - 0.5) * 30, y + 20, x + (random() - 0.5) * 20, y + 25 + random() * 40);
    g.stroke();
  }
  g.strokeStyle = "rgba(60,40,20,0.55)";
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, 125, 125);
  const cloth = new THREE.CanvasTexture(weave);
  cloth.colorSpace = THREE.SRGBColorSpace;
  const fabric = (color, glow) => new THREE.MeshStandardMaterial({ color, map: cloth, bumpMap: cloth, bumpScale: 3, side: THREE.DoubleSide, roughness: 0.82, metalness: 0, envMap: env, envMapIntensity: 0.55, emissive: glow, emissiveMap: cloth });
  const fabrics = [fabric(0xc95a1c, 0x2a0e02), fabric(0xd8d0bd, 0x221d12)];
  const chute = new THREE.Group();
  const folds = []; // [geometry, as it flies, as it lies]
  for (let i = 0; i < 24; i++) {
    for (const [from, to] of [[0.045, 0.156], [0.159, 0.27], [0.273, 0.37]]) {
      const geometry = new THREE.SphereGeometry(0.24, 10, 12, (i / 24) * Math.PI * 2, (Math.PI * 2) / 24 * 0.985, Math.PI * from, Math.PI * (to - from));
      const p = geometry.attributes.position, uv = geometry.attributes.uv;
      const lying = new Float32Array(p.count * 3);
      const v = new THREE.Vector3();
      for (let k = 0; k < p.count; k++) {
        v.fromBufferAttribute(p, k);
        const across = (k % 11) / 10;
        v.multiplyScalar(1 + 0.055 * Math.sin(Math.PI * across));
        p.setXYZ(k, v.x, v.y, v.z);
        uv.setXY(k, across, Math.floor(k / 11) / 12);
        const wrinkle = rough({ x: v.x * 9, y: v.y * 9, z: v.z * 9 }, 1.4);
        const more = rough({ x: v.z * 17 + 3, y: v.x * 17, z: v.y * 17 }, 1.2);
        // heights are set so that after the flattening (to 0.15) the folds still stand up from the ground
        lying.set([v.x * (1.05 + wrinkle * 0.6) + more * 0.07, Math.abs(wrinkle) * 0.34 + Math.abs(more) * 0.2, v.z * (0.62 + more * 0.6) + wrinkle * 0.07], k * 3);
      }
      geometry.computeVertexNormals();
      folds.push([geometry, p.array.slice(), lying]);
      chute.add(new THREE.Mesh(geometry, fabrics[i % 2]));
    }
  }
  chute.position.y = 0.34;
  let folded = 0;
  const fold = (k) => {
    if (Math.abs(k - folded) < 0.001) return;
    folded = k;
    for (const [geometry, flying, lying] of folds) {
      const array = geometry.attributes.position.array;
      for (let i = 0; i < array.length; i++) array[i] = flying[i] + (lying[i] - flying[i]) * k;
      geometry.attributes.position.needsUpdate = true;
      geometry.computeVertexNormals();
    }
  };
  // the lines, each in pieces, so that they can go slack, sag and lie on the ground behind the falling cloth
  const rim = 0.24 * Math.sin(Math.PI * 0.37);
  const cords = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2);
  const PIECES = 10;
  const strings = new Float32Array((cords.length * PIECES + 4) * 6);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.BufferAttribute(strings, 3));
  const lines = new THREE.LineSegments(shape, new THREE.LineBasicMaterial({ color: 0xcfc4ac, transparent: true, opacity: 0.8 }));
  lines.frustumCulled = false;
  let draped = -1;
  const drape = (k, cloth) => {
    if (Math.abs(k - draped) < 0.001) return;
    draped = k;
    let o = 0;
    const put = (v) => {
      strings.set([v.x, v.y, v.z], o);
      o += 3;
    };
    const from = new THREE.Vector3(0, 0.17 - 0.125 * k, 0);
    const point = (a, i, u) => {
      const end = new THREE.Vector3(Math.cos(a) * rim, 0.34 + 0.24 * Math.cos(Math.PI * 0.37), Math.sin(a) * rim);
      end.lerp(new THREE.Vector3(cloth.x + Math.cos(a) * rim, 0.01, cloth.z + Math.sin(a) * rim * 0.62), k);
      const v = from.clone().lerp(end, u);
      const slack = Math.sin(Math.PI * u) * k;
      v.y = Math.max(-0.028, v.y - slack * 0.3);
      v.x += Math.sin(u * 11 + i * 2.3) * 0.045 * slack;
      v.z += Math.cos(u * 9 + i * 1.7) * 0.045 * slack;
      return v;
    };
    cords.forEach((a, i) => {
      for (let j = 0; j < PIECES; j++) {
        put(point(a, i, j / PIECES));
        put(point(a, i, (j + 1) / PIECES));
      }
    });
    for (let i = 0; i < 4; i++) {
      put(from);
      put(new THREE.Vector3(Math.cos((i * Math.PI) / 2) * 0.125, 0.035, Math.sin((i * Math.PI) / 2) * 0.125));
    }
    shape.attributes.position.needsUpdate = true;
  };
  drape(0, new THREE.Vector3());
  probe.add(chute, lines);
  return { probe, chute, lines, fold, drape };
}
// a soft shadow on the ground, so that a thing stands on it and does not hover
function contactShadow(width) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width), new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0x000000, transparent: true, depthWrite: false, opacity: 0 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}
EXHIBITS.titan = {
  note: "titanNote",
  hideSolar: true,
  label: () => "Titan",
  place() {
    const f = planetFrame("Saturn");
    const point = f.at.clone().addScaledVector(f.side, 5 * f.r).addScaledVector(f.up, 0.8 * f.r);
    const size = f.r * 0.5;
    const eye = point.clone().addScaledVector(f.out, -3.4 * size).addScaledVector(f.side, 1.2 * size).addScaledVector(f.up, 1.1 * size);
    this.at = { sun: f.sun, size };
    return { point, eye };
  },
  build(point, eye) {
    const { sun, size } = this.at;
    const group = new THREE.Group();
    const toEye = eye.clone().sub(point).normalize();
    const toSun = sun.clone().sub(point).normalize().multiplyScalar(0.7).add(toEye).normalize();
    // the moon from outside: thick orange haze in slow bands, a soft blue-grey outer layer glowing at the edge
    const air = (radius, outer) => new THREE.Mesh(
      new THREE.SphereGeometry(radius, 128, 96),
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uSun: { value: toSun }, uOn: { value: 1 } },
        vertexShader: "varying vec3 vLocal, vN, vW, vV; void main() { vLocal = position; vN = normalize(normalMatrix * normal); vW = normalize(mat3(modelMatrix) * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }",
        fragmentShader: `uniform float uTime, uOn; uniform vec3 uSun; varying vec3 vLocal, vN, vW, vV; ${NOISE_GLSL}
          void main() {
            vec3 p = normalize(vLocal);
            float mu = abs(dot(normalize(vN), normalize(vV)));
            float day = smoothstep(-0.25, 0.75, dot(normalize(vW), uSun));
            ${outer
              ? "float rim = pow(1.0 - mu, 2.2) * smoothstep(0.0, 0.3, mu); gl_FragColor = vec4(mix(vec3(0.55, 0.45, 0.4), vec3(0.55, 0.68, 0.95), pow(1.0 - mu, 3.0)), rim * (0.15 + 0.95 * day) * uOn * 1.5);"
              : "float swirl = fbm(p * 3.0 + vec3(uTime * 0.03, 0.0, 0.0)); float band = fbm(vec3(p.y * 7.0 + swirl * 1.8, swirl, uTime * 0.01)); vec3 col = mix(vec3(0.62, 0.33, 0.08), vec3(0.96, 0.68, 0.27), smoothstep(0.32, 0.68, band)); col = mix(col, vec3(0.42, 0.2, 0.06), smoothstep(0.55, 0.95, p.y)); col *= (0.12 + 0.95 * day) * (0.55 + 0.45 * mu); gl_FragColor = vec4(col, uOn);"}
          }`,
        transparent: true,
        depthWrite: false,
      })
    );
    const globe = new THREE.Group();
    const ball = air(0.64, false), halo = air(0.72, true);
    globe.add(ball, halo);
    // To the eye the surface is hidden. On a button the map made by Cassini in near infrared light (938 nm, PIA19658) shows through.
    const chart = new THREE.Mesh(new THREE.SphereGeometry(0.642, 96, 64), new THREE.MeshBasicMaterial({ map: sharpMap("textures/titan.jpg"), color: 0x8c8c8c, transparent: true, opacity: 0, depthWrite: false }));
    chart.renderOrder = 1;
    const chartName = labelSprite(({ de: "Infrarot: die Oberfläche unter dem Dunst", ja: "赤外線：もやの下の地表", bg: "Инфрачервено: повърхността под мъглата" })[lang] ?? "Infrared: the surface under the haze");
    chartName.position.copy(point);
    chartName.center.set(0.5, 6); // under the moon
    globe.add(chart);
    // the descent: sky, ground, haze, the probe, rain
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(13, 48, 32),
      new THREE.ShaderMaterial({
        uniforms: { uOn: { value: 0 }, uDeep: { value: 0 } },
        vertexShader: LOCAL_VERTEX,
        fragmentShader: `uniform float uOn, uDeep; varying vec3 vLocal;
          void main() {
            float up = normalize(vLocal).y;
            vec3 col = mix(vec3(0.6, 0.38, 0.16), vec3(0.2, 0.1, 0.05), smoothstep(-0.05, 0.75, up));
            col = mix(col, vec3(0.72, 0.45, 0.17), uDeep);
            gl_FragColor = vec4(col, uOn);
          }`,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      })
    );
    sky.renderOrder = -3;
    const world = new THREE.Group(); // tilted towards the camera while high up, so that one looks down on the rivers
    world.rotation.order = "YXZ";
    world.rotation.y = Math.atan2(toEye.x, toEye.z);
    const land = new THREE.Group();
    const ground = titanGround();
    ground.renderOrder = -2;
    const random = mulberry(2005);
    land.add(ground);
    const under = contactShadow(0.46), beside = contactShadow(0.62);
    under.position.y = 0.006;
    beside.position.set(0.42, 0.008, -0.1);
    land.add(under, beside);
    land.userData.shadows = [under, beside];
    const model = huygensModel();
    model.probe.scale.setScalar(1.25);
    // streaks and wisps of haze rushing past on the way down
    const wisps = new THREE.Group();
    for (let i = 0; i < (IS_MOBILE ? 26 : 60); i++) {
      const puff = puffSprite(i, false);
      puff.userData = { x: (random() - 0.5) * 6, z: (random() - 0.5) * 5 - 0.5, from: random(), size: 0.5 + random() * 1.4 };
      puff.material.color.setHSL(0.08 + random() * 0.03, 0.7, 0.45 + random() * 0.25);
      wisps.add(puff);
    }
    const count = IS_MOBILE ? 500 : 1400;
    const drops = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) drops.set([(random() - 0.5) * 5, random(), (random() - 0.5) * 5], i * 3);
    const dropShape = new THREE.BufferGeometry();
    dropShape.setAttribute("position", new THREE.BufferAttribute(drops, 3));
    // methane rain falls slowly: big drops in weak gravity
    const rain = new THREE.Points(dropShape, new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uOn: { value: 0 }, uHigh: { value: 2.4 } },
      vertexShader: "uniform float uTime, uHigh; void main() { vec3 p = vec3(position.x, fract(position.y - uTime * 0.12) * uHigh, position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_PointSize = 5.0; }",
      fragmentShader: "uniform float uOn; void main() { vec2 q = (gl_PointCoord - 0.5) * vec2(3.2, 1.0); gl_FragColor = vec4(1.0, 0.85, 0.62, (1.0 - smoothstep(0.2, 0.5, length(q))) * 0.7 * uOn); }",
      transparent: true,
      depthWrite: false,
    }));
    rain.frustumCulled = false;
    const dust = new THREE.Group();
    for (let i = 0; i < 14; i++) {
      const puff = puffSprite(i, false);
      puff.material.color.set(0xb88a58);
      dust.add(puff);
    }
    const day = new THREE.DirectionalLight(0xffc27a, 2.4);
    day.position.set(-0.8, 0.9, 0.2);
    const fill = new THREE.DirectionalLight(0xff9a50, 0.8);
    fill.position.set(0.6, 0.4, 1);
    land.add(rain, dust);
    world.add(land, model.probe, wisps, day, day.target, fill, fill.target);
    world.visible = false;
    group.add(sky, globe, world, new THREE.AmbientLight(0xffd0a0, 0.3));
    group.position.copy(point);
    group.scale.setScalar(size);
    // where we are, in words
    const stages = find4(
      ["Entering the haze", "Through nitrogen and methane", "Below the haze: rivers and a lake", "On the parachute", "Landed: about -179 °C"],
      ["Eintritt in den Dunst", "Durch Stickstoff und Methan", "Unter dem Dunst: Flüsse und ein See", "Am Fallschirm", "Gelandet: etwa -179 °C"],
      ["もやに突入", "窒素とメタンの中を降下", "もやの下: 川と湖", "パラシュートで降下", "着陸: 約-179 °C"],
      ["Навлизане в мъглата", "През азот и метан", "Под мъглата: реки и езеро", "С парашут", "Кацна: около -179 °C"]
    );
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 32;
    const words = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), sizeAttenuation: false, depthTest: false, transparent: true }));
    words.scale.set(0.64, 0.04, 1);
    words.position.copy(point).add(new THREE.Vector3(0, 0.7 * size, 0));
    const texts = find4(["▶ Fly into Titan", "◀ Back to the moon"], ["▶ In Titan eintauchen", "◀ Zurück zum Mond"], ["▶ タイタンへ突入", "◀ 衛星にもどる"], ["▶ Навлез в Титан", "◀ Обратно към луната"]);
    // mode: 0 outside, 1 the flight down, 2 held above the rivers
    const show = (mode) => {
      group.userData.mode = mode;
      group.userData.start = performance.now();
      const b = document.getElementById("exhibit-button");
      if (b) b.textContent = texts[mode ? 1 : 0];
    };
    group.userData = { chart: [chart, chartName], globe, ball, halo, sky, world, land, ground, wisps, rain, dust, ...model, words, canvas, stages, said: -1, mode: 0, start: 0, near: size * 0.02, extraMarks: [chartName, words], button: { text: texts[0], press: () => show(group.userData.mode ? 0 : 1) } };
    // the stage of the rivers does not break off the landing: the film runs on until the probe lies on the ground
    group.userData.stage = (id) => {
      if (id === "titanrivers" && group.userData.mode === 1) return;
      show(id === "titanland" || id === "titanrivers" ? 1 : 0);
    };
    return group;
  },
  step(model, t, now) {
    const d = model.userData;
    const smooth = THREE.MathUtils.smoothstep;
    // held above the rivers (mode 2): Huygens has long landed, so it lies on the ground
    const s = !d.mode ? 0 : REDUCED_MOTION ? 30 : d.mode === 2 ? 20 : (performance.now() - d.start) / 1000;
    d.ball.material.uniforms.uTime.value = d.halo.material.uniforms.uTime.value = now % 1000;
    d.ground.material.uniforms.uTime.value = d.rain.material.uniforms.uTime.value = now % 1000;
    // 0 to 3 s: towards the moon, until its haze swallows us
    const dive = d.mode === 2 ? 1 : smooth(s, 0, 3.2);
    d.globe.visible = dive < 0.99;
    d.globe.scale.setScalar(1 + dive * dive * 3); // never past the camera: its edge would pop away
    d.ball.material.uniforms.uOn.value = d.halo.material.uniforms.uOn.value = (1 - smooth(dive, 0.55, 0.97)) * smooth(t, 0, 2.5); // Titan fades in
    // the map under the haze is shown only when asked for, by its own small button above the one of the landing
    let peek = document.getElementById("titan-peek");
    if (!peek) {
      peek = document.createElement("button");
      peek.id = "titan-peek";
      peek.type = "button";
      peek.addEventListener("click", () => (d.peek = !d.peek));
      document.body.append(peek);
    }
    if (d.mode) d.peek = false;
    peek.hidden = !!d.mode || !!pathJump;
    const peekWords = ({ de: ["Unter den Dunst schauen", "Dunst wieder zeigen"], ja: ["もやの下を見る", "もやを戻す"], bg: ["Поглед под мъглата", "Върни мъглата"] })[lang] ?? ["Look under the haze", "Show the haze again"];
    if (peek.textContent !== peekWords[d.peek ? 1 : 0]) peek.textContent = peekWords[d.peek ? 1 : 0];
    const landing = document.getElementById("exhibit-button")?.getBoundingClientRect();
    if (landing?.height) peek.style.bottom = `${innerHeight - landing.top + 8}px`;
    d.through = THREE.MathUtils.clamp((d.through ?? 0) + (d.peek ? 0.03 : -0.05), 0, 1);
    const through = d.through;
    const [chart, chartName] = d.chart;
    chart.material.opacity = 0.92 * through;
    chart.rotation.y = t * 0.05;
    chartName.visible = through > 0.5;
    d.sky.visible = dive > 0.5;
    d.sky.material.uniforms.uOn.value = smooth(dive, 0.55, 1);
    d.sky.material.uniforms.uDeep.value = 1 - smooth(s, 5, 8.5);
    d.world.visible = d.sky.visible;
    d.words.visible = s > 0.8;
    // three seconds after the landing: half a turn round the probe, slowly. The camera goes round, the scene and the stars stand still;
    // when the film is left, the turn is taken back.
    const turn = REDUCED_MOTION || d.mode !== 1 ? 0 : Math.PI * THREE.MathUtils.smootherstep(s, 20, 36);
    const step = turn - (d.turned ?? 0);
    if (step) {
      d.turned = turn;
      const centre = d.world.getWorldPosition(new THREE.Vector3());
      const upright = new THREE.Vector3(0, 1, 0).applyQuaternion(d.world.getWorldQuaternion(new THREE.Quaternion()));
      for (const v of [camera.position, controls.target]) v.sub(centre).applyAxisAngle(upright, -step).add(centre);
      camera.lookAt(controls.target);
    }
    if (!d.mode) return;
    // the ground comes up out of the haze, then the probe sinks onto it
    const near = smooth(s, 5.5, 10);
    const low = smooth(s, 11.5, 17);
    d.land.visible = s > 5.2;
    d.ground.material.uniforms.uOn.value = smooth(s, 5.2, 8.5); // out of the haze, softly
    d.land.position.y = -7 + near * 6.35 + low * 0.3;
    d.land.scale.setScalar(0.75 + 0.25 * low);
    d.world.rotation.x = 0.5 * (1 - low) + 0.12 * low;
    // after touchdown we come close, to see the probe and the ground
    const close = smooth(s, 18, 22);
    d.world.scale.setScalar(1 + close * 0.9);
    d.world.position.set(0, close * 0.28, 0);
    const touched = s >= 17;
    d.probe.position.set((1 - low) * 0.06 * Math.sin(now * 0.8), touched ? -0.319 : -0.04 - low * 0.279, 0);
    d.probe.rotation.set((1 - low) * 0.05 * Math.sin(now * 1.1), (1 - low) * 0.18 * Math.sin(now * 0.35), (1 - low) * 0.06 * Math.sin(now * 1.3));
    // the parachute settles beside it
    const flop = smooth(s, 17, 19);
    d.fold(flop);
    const [under, beside] = d.land.userData.shadows;
    under.material.opacity = 0.75 * smooth(s, 14, 17);
    beside.material.opacity = 0.45 * flop;
    d.chute.position.set(flop * 0.42, 0.34 - flop * 0.348, -flop * 0.1);
    d.chute.scale.set(1, 1 - flop * 0.62, 1);
    d.drape(smooth(s, 17, 19.8), d.chute.position);
    for (const puff of d.wisps.children) {
      const { x, z, from, size } = puff.userData;
      const y = ((from + s * 0.32) % 1) * 6 - 2.5;
      puff.position.set(x, y, z);
      puff.scale.set(size * 1.7, size * 0.7, 1);
      puff.material.opacity = 0.55 * smooth(s, 2, 3.5) * (1 - smooth(s, 7, 10.5)) * (1 - Math.abs(y - 0.5) / 3.2);
    }
    d.rain.material.uniforms.uOn.value = smooth(s, 8, 12);
    const since = s - 17;
    d.dust.children.forEach((puff, i) => {
      puff.visible = since > 0 && since < 3;
      if (!puff.visible) return;
      const a = (i / 14) * Math.PI * 2;
      puff.position.set(Math.cos(a) * (0.15 + since * 0.14), 0.05 + since * 0.03, Math.sin(a) * (0.15 + since * 0.14));
      puff.scale.setScalar(0.12 + since * 0.12);
      puff.material.opacity = 0.5 * (1 - since / 3);
    });
    const said = d.mode === 2 ? 2 : s < 3.2 ? 0 : s < 7 ? 1 : s < 11.5 ? 2 : s < 17 ? 3 : 4;
    if (said === d.said) return;
    d.said = said;
    const g = d.canvas.getContext("2d");
    g.clearRect(0, 0, 512, 32);
    g.font = "600 21px system-ui, sans-serif";
    g.textAlign = "center";
    g.shadowColor = "rgba(0,0,0,0.9)";
    g.shadowBlur = 5;
    g.fillStyle = "#fff0da";
    g.fillText(d.stages[said], 256, 22);
    d.words.material.map.needsUpdate = true;
  },
};
// where a discovery really is, in light years from the Sun (x, y, z): the stars and nebulae from their sky position, the places in the Solar
// System from the map (its squeeze of the distances undone)
const PATH_SKY = { pds70c: PDS70, andromeda: ANDROMEDA, pds70: PDS70, proxima: PROXIMA, trappist: TRAPPIST, pillars: PILLARS, crab: CRAB, crabheart: CRAB, betelgeuse: BETELGEUSE, betelgeuseboom: BETELGEUSE, peg51: PEG51, ringneb: RINGNEB, sgrA: SGR_A, m87: M87, m87ring: M87, m87hole: M87, gw: GW_PLACE };
const PATH_PLACE = { "Sagittarius A*": SGR_A };
const PATH_BODY = { europa: "Jupiter", redspot: "Jupiter", io: "Jupiter", sl9: "Jupiter", saturnrings: "Saturn", enceladus: "Saturn", olympus: "Mars", pluto: "Pluto", dart: "Earth", dartwhere: "Earth", oumuamua: "Earth", titan: "Saturn" };
function pathWhere(link) {
  const sky = link.kind === "view" ? PATH_SKY[link.id] : PATH_PLACE[link.id];
  if (sky) {
    const { ra, dec, ly } = sky;
    return new THREE.Vector3(ly * Math.cos(dec * DEG) * Math.cos(ra * DEG), ly * Math.cos(dec * DEG) * Math.sin(ra * DEG), ly * Math.sin(dec * DEG));
  }
  // in the Solar System: a body of the map, or the point the picture itself stands at (Halley in 1986, Voyager 1 in 1990)
  let p;
  const body = solar.bodies.find((b) => b.name === (PATH_BODY[link.id] ?? (link.kind === "earth" ? "Earth" : null)));
  if (body) p = body.mesh.getWorldPosition(new THREE.Vector3());
  else if (link.kind === "view" && EXHIBITS[link.id]) p = EXHIBITS[link.id].place().point;
  else return new THREE.Vector3();
  const q = p.sub(solar.group.getWorldPosition(new THREE.Vector3()));
  const d = q.length();
  const au = realScale ? d / REAL_K : (d / 0.3) ** 2; // mapEcliptic: 0.3 * sqrt(r) map units for r AU
  return d > 0 ? q.multiplyScalar((au * LY_PER_AU) / d) : q;
}
const pathBar = document.getElementById("dpath");
let pathList = [];
let pathIndex = -1;
let pathWarp = 0; // the streaks of the jump (stepWarp)
let pathJump = null; // the jump under way: its timers
// The real picture beside our drawing of it: a small copy above the bar, a tap shows it large with what it is and whose it is.
const REAL_PHOTOS = {
  "m87-black-hole": { src: "images/real/m87.jpg", credit: "EHT Collaboration (ESO, eso1907a), CC BY 4.0",
    de: "Echte Aufnahme: der Schatten des Schwarzen Lochs in M87, gemessen mit Radiowellen (1,3 mm), veröffentlicht 2019.", en: "Real image: the shadow of the black hole in M87, measured with radio waves (1.3 mm), published in 2019.", ja: "本物の画像:M87のブラックホールの影を電波(1.3 mm)で測定したもの。2019年に公開されました。", bg: "Истинско изображение: сянката на черната дупка в M87, измерена с радиовълни (1,3 mm), публикувана през 2019 г." },
  "pds-70-b": { src: "images/real/pds70.jpg", credit: "ESO/A. Müller et al. (eso1821a), CC BY 4.0",
    de: "Echte Aufnahme in Infrarot: der junge Planet PDS 70 b als heller Punkt rechts der Mitte. Der Stern ist abgedeckt.", en: "Real infrared image: the young planet PDS 70 b is the bright point right of the middle. The star is masked.", ja: "本物の赤外線画像:若い惑星PDS 70 bが、中央の右にある明るい点です。恒星は隠してあります。", bg: "Истинско инфрачервено изображение: младата планета PDS 70 b е ярката точка вдясно от средата. Звездата е закрита." },
  "pluto-heart": { src: "images/real/pluto.jpg", credit: "NASA/Johns Hopkins University Applied Physics Laboratory/Southwest Research Institute (PIA19952)",
    de: "Echte Aufnahme der Sonde New Horizons vom 14. Juli 2015. Die Farben sind verstärkt.", en: "Real picture by the New Horizons probe, 14 July 2015. The colours are enhanced.", ja: "探査機ニュー・ホライズンズが2015年7月14日に撮った本物の写真です。色は強調してあります。", bg: "Истинска снимка на сондата Ню Хоризонтс от 14 юли 2015 г. Цветовете са усилени." },
  "pillars-of-creation": { src: "images/real/pillars.jpg", credit: "NASA, ESA/Hubble and the Hubble Heritage Team (heic1501a), CC BY 4.0",
    de: "Echte Aufnahme des Weltraumteleskops Hubble (Kamera WFC3, veröffentlicht 2015): die Säulen der Schöpfung im Adlernebel, in sichtbarem Licht.", en: "Real picture by the Hubble Space Telescope (WFC3 camera, released 2015): the Pillars of Creation in the Eagle Nebula, in visible light.", ja: "ハッブル宇宙望遠鏡(WFC3カメラ、2015年公開)が可視光で撮った本物の写真:わし星雲の「創造の柱」です。", bg: "Истинска снимка на космическия телескоп Хъбъл (камера WFC3, публикувана през 2015 г.): Стълбовете на сътворението в Орловата мъглявина, във видима светлина." },
  "crab-nebula": { src: "images/real/crab.jpg", credit: "NASA, ESA and Allison Loll/Jeff Hester (Arizona State University); Davide De Martin (ESA/Hubble) (heic0515a), CC BY 4.0",
    de: "Echte Aufnahme von Hubble (Kamera WFPC2, aus 24 Aufnahmen zusammengesetzt, veröffentlicht 2005): der Krebsnebel, der Überrest einer Supernova.", en: "Real picture by Hubble (WFPC2 camera, put together from 24 exposures, released 2005): the Crab Nebula, the remains of a supernova.", ja: "ハッブル(WFPC2カメラ、24枚の画像を合成、2005年公開)が撮った本物の写真:超新星爆発の残がいであるかに星雲です。", bg: "Истинска снимка на Хъбъл (камера WFPC2, сглобена от 24 експозиции, публикувана през 2005 г.): Рачешката мъглявина, остатъкът от свръхнова." },
  "ring-nebula": { src: "images/real/ringneb.jpg", credit: "NASA, ESA and C. Robert O'Dell (Vanderbilt University) (heic1310a), CC BY 4.0",
    de: "Echte Aufnahme von Hubble (Kamera WFC3, veröffentlicht 2013): der Ringnebel M57, zusammen mit schon vorhandenen Daten von Teleskopen am Boden.", en: "Real picture by Hubble (WFC3 camera, released 2013): the Ring Nebula, M57, together with existing data from ground-based telescopes.", ja: "ハッブル(WFC3カメラ、2013年公開)が撮った本物の写真:こと座のリング星雲M57です。地上望遠鏡の既存データも合わせてあります。", bg: "Истинска снимка на Хъбъл (камера WFC3, публикувана през 2013 г.): Пръстеновидната мъглявина M57, заедно със съществуващи данни от наземни телескопи." },
  "io-volcanoes": { src: "images/real/io.jpg", credit: "NASA/JPL/University of Arizona (PIA02308)",
    de: "Echte Aufnahme der Sonde Galileo vom 3. Juli 1999, ein Farbmosaik aus etwa 130.000 km Abstand.", en: "Real picture by the Galileo probe, 3 July 1999, a colour mosaic from about 130,000 km away.", ja: "探査機ガリレオが1999年7月3日に約13万kmの距離から撮った、本物のカラーモザイク写真です。", bg: "Истинска снимка на сондата Галилео от 3 юли 1999 г., цветна мозайка от разстояние около 130 000 km." },
  "enceladus-plumes": { src: "images/real/enceladus.jpg", credit: "NASA/JPL/Space Science Institute (PIA11688)",
    de: "Echte Aufnahme der Sonde Cassini vom Februar 2010, in Schwarzweiß: Fontänen aus Wassereis und Dampf entlang der Tigerstreifen am Südpol von Enceladus.", en: "Real picture by the Cassini probe from February 2010, in black and white: plumes of water ice and vapour along the tiger stripes near the south pole of Enceladus.", ja: "探査機カッシーニが2010年2月に撮った本物の白黒写真:エンケラドスの南極近くにある「虎の縞模様」から噴き出す、水の氷と水蒸気のふん出です。", bg: "Истинска черно-бяла снимка на сондата Касини от февруари 2010 г.: струи от воден лед и пара по „тигровите ивици“ близо до южния полюс на Енцелад." },
  "titan-huygens": { src: "images/real/titan.jpg", credit: "NASA/JPL/ESA/University of Arizona (PIA07232)",
    de: "Echte Aufnahme der Sonde Huygens vom 14. Januar 2005 von Titans Oberfläche. Die Farben sind aus Messdaten hinzugefügt.", en: "Real picture by the Huygens probe, 14 January 2005, of the surface of Titan. The colours are added from measured data.", ja: "探査機ホイヘンスが2005年1月14日にタイタンの表面で撮った本物の写真です。色は測定データから付けてあります。", bg: "Истинска снимка на сондата Хюйгенс от 14 януари 2005 г. на повърхността на Титан. Цветовете са добавени по измерени данни." },
  "pale-blue-dot": { src: "images/real/paleblue.jpg", credit: "NASA/JPL-Caltech (PIA00452)",
    de: "Echte Aufnahme von Voyager 1 vom 14. Februar 1990: Die Erde ist nur ein Lichtpunkt, kleiner als ein Bildpunkt.", en: "Real picture by Voyager 1, 14 February 1990: the Earth is only a point of light, smaller than a pixel.", ja: "ボイジャー1号が1990年2月14日に撮った本物の写真:地球は小さな光の点で、1ピクセルより小さく写っています。", bg: "Истинска снимка на Вояджър 1 от 14 февруари 1990 г.: Земята е само светла точка, по-малка от пиксел." },
};
let realPhoto = null;
function showRealPhoto(photo) {
  let button = document.getElementById("dpath-photo");
  if (!button) {
    button = document.createElement("button");
    button.id = "dpath-photo";
    button.type = "button";
    button.append(document.createElement("img"), document.createElement("span"));
    pathBar.append(button);
    button.addEventListener("click", openRealPhoto);
  }
  realPhoto = photo ?? null;
  button.hidden = !photo;
  if (!photo) return document.getElementById("real-photo")?.remove();
  button.firstChild.src = photo.src;
  button.firstChild.alt = "";
  button.lastChild.textContent = { de: "Echtes Bild", ja: "本物の写真", bg: "Истинска снимка" }[lang] ?? "Real picture";
}
function openRealPhoto() {
  if (!realPhoto) return;
  const sheet = document.createElement("button");
  sheet.id = "real-photo";
  sheet.type = "button";
  const picture = document.createElement("img");
  picture.src = realPhoto.src;
  picture.alt = realPhoto[lang] ?? realPhoto.en;
  const words = document.createElement("p");
  words.textContent = realPhoto[lang] ?? realPhoto.en;
  const credit = document.createElement("small");
  credit.textContent = realPhoto.credit;
  sheet.append(picture, words, credit);
  sheet.addEventListener("click", () => sheet.remove());
  document.body.append(sheet);
}
const TRAIL_OBJECT = {
  "51-peg-b": "51 Pegasi b", "andromeda-collision": "Andromeda", "betelgeuse-dimming": { de: "Beteigeuze", en: "Betelgeuse" }, "crab-nebula": { de: "Krebsnebel M1", en: "Crab Nebula M1" },
  "dart-impact": "Dimorphos", "enceladus-plumes": "Enceladus", "europa-ocean": "Europa", "gravitational-waves": "GW150914", "great-red-spot": "Jupiter", halley: { de: "1P/Halley", en: "1P/Halley" },
  "io-volcanoes": "Io", "m87-black-hole": "M87*", "olympus-mons": "Olympus Mons", oumuamua: "ʻOumuamua", "pale-blue-dot": { de: "Erde", en: "Earth" }, "pds-70-b": "PDS 70",
  "pillars-of-creation": { de: "Adlernebel M16", en: "Eagle Nebula M16" }, "pluto-heart": "Pluto", "proxima-cen-b": "Proxima b", "ring-nebula": "M57", "sagittarius-a-star": "Sgr A*",
  "saturn-rings": "Saturn", "shoemaker-levy-9": "Shoemaker-Levy 9", "titan-huygens": "Titan", "trappist-1": "TRAPPIST-1",
};
// the short name of the stop, with the name of the object in orange: where the short name holds it already, that part, else behind it
function trailName(el, hook, id) {
  const entry = TRAIL_OBJECT[id];
  const name = entry && typeof entry === "object" ? (entry[lang] ?? entry.en) : entry;
  const mark = document.createElement("b");
  mark.className = "dpath-object";
  const at = name ? hook.indexOf(name) : -1;
  mark.textContent = name ?? "";
  if (!name) el.textContent = hook;
  else if (at < 0) el.replaceChildren(`${hook} · `, mark);
  else el.replaceChildren(hook.slice(0, at), mark, hook.slice(at + name.length));
}
function showPathStop(jumping = false, seconds = 0) {
  const tx = pathText();
  const e = pathList[pathIndex];
  if (!e) return;
  const local = (o) => (o ? (o[lang] ?? o.en) : "");
  pathBar.classList.toggle("jumping", jumping);
  // on a phone only the number of the stop
  document.getElementById("dpath-k").textContent = `${matchMedia("(max-width: 640px)").matches ? "" : `${tx.kicker} · `}${pathIndex + 1} / ${pathList.length}`;
  trailName(document.getElementById("dpath-name"), local(e.hook) || local(e.title), e.id);
  document.getElementById("dpath-info").textContent = seconds >= 1 ? tx.light(lightTimeText(seconds)) : seconds < 0 ? tx.near : local(e.title);
  showRealPhoto(jumping ? null : REAL_PHOTOS[e.id]);
  document.getElementById("dpath-prev").disabled = pathIndex <= 0;
  document.getElementById("dpath-next").disabled = pathIndex >= pathList.length - 1;
}
function clearPathJump() {
  for (const id of pathJump ?? []) clearTimeout(id);
  pathJump = null;
  pathWarp = 0;
}
// go to stop i: a real flight from where we are (the Earth at the start) to the picture of the next discovery. The camera turns towards it,
// speeds up, crosses the map (the stars stream past it) on a gentle curve, slows down and arrives at the view of the picture; the picture
// it leaves stays until it is well behind, the new one is built on the way and grows ahead. Longer ways take longer, from 4.5 to 9 s. The
// bar says the time light itself needs for that way.
function pathGo(i) {
  if (i < 0 || i >= pathList.length) return;
  clearPathJump();
  library.leave();
  tellOwnStory();
  const from = pathIndex >= 0 ? pathWhere(pathList[pathIndex].fly) : pathWhere({ kind: "earth" });
  const leavingAndromeda = pathList[pathIndex]?.id === "andromeda-collision";
  pathIndex = i;
  const e = pathList[i];
  const toAndromeda = e.id === "andromeda-collision";
  const seconds = pathWhere(e.fly).distanceTo(from) * SECONDS_PER_YEAR; // a light year is the way light goes in a (Julian) year
  track(`path-step-${e.id}`);
  if (i === pathList.length - 1) trackOnce("path-complete");
  // in the same place of the Solar System (two pictures at Jupiter, say), or for a visitor who asked for less motion: the usual soft flight
  if (REDUCED_MOTION || seconds < 1) {
    discoveryShow(e.fly);
    showPathStop(false, seconds < 1 ? -1 : seconds);
    library.read(e.id);
    drift = driftFor(e.id, 5); // after its soft flight
    return;
  }
  // the move; pathFlight adds the turn. The long way to and from Andromeda takes half as long.
  const film = Math.min(11, Math.max(7, 7 + Math.log10(Math.max(1, seconds)) * 0.55)) * 1000 * (toAndromeda || leavingAndromeda ? 0.5 : 1);
  showPathStop(true, seconds);
  const ex = e.fly.kind === "view" ? EXHIBITS[e.fly.id] : null;
  let path;
  if (ex) {
    // where the picture will be seen from: known before it is built
    const { point, eye } = ex.place();
    path = pathFlight({ position: eye, target: point }, film);
    // to Andromeda we fly backwards out of the Solar System and the Milky Way, and turn to the two galaxies at the end
    if (toAndromeda) {
      path.back = 0.7;
      Object.assign(path, { turnMs: 1000, moveAt: 800, ms: film + 800 }); // it already looks back at the Sun: no long turn first
    }
    pathJump = [setTimeout(() => {
      discoveryShow(e.fly); // the new picture (the old one goes, it is far behind now); its own short flight is replaced by ours
      flight = path;
    }, path.moveAt + film * (toAndromeda ? 0.52 : 0.35))]; // a third of the way out, after the turn (backwards: shortly before the turn round)
  } else {
    // a place of the map (Sagittarius A*): it decides itself where to look from; its flight is stretched into ours
    discoveryShow(e.fly);
    if (flight?.view) path = pathFlight(flight.view, film);
    pathJump = [];
  }
  const whole = path?.ms ?? film;
  // the story of this stop begins on arrival
  pathJump.push(setTimeout(() => library.read(e.id), Math.max(1500, whole - 3500)));
  pathJump.push(setTimeout(() => {
    pathJump = null;
    showPathStop(false, seconds);
    drift = driftFor(e.id, 3);
  }, whole));
}
// the flight of the trail: a curve from the camera to the view, bent sideways by an eighth of its length, so it does not run straight
// through what lies between (stepFlight moves along it)
const pathTmpA = new THREE.Vector3();
const pathTmpB = new THREE.Vector3();
const pathQ = new THREE.Quaternion();
const pathQ0 = new THREE.Quaternion();
const pathBackA = new THREE.Vector3();
const pathBackB = new THREE.Vector3();
const pathBackZero = new THREE.Vector3();
const pathBackM = new THREE.Matrix4();
const pathBackQ1 = new THREE.Quaternion();
const pathBackQ2 = new THREE.Quaternion();
const PATH_TURN = 2500; // the turn towards the next discovery, in ms, for a small turn
const PATH_TURN_MAX = 5000; // and for a full turn round
function pathFlight(view, ms) {
  const fromPos = camera.position.clone();
  const way = view.position.clone().sub(fromPos);
  const side = way.clone().cross(camera.up);
  if (side.lengthSq() < 1e-12) side.set(1, 0, 0);
  side.normalize().multiplyScalar(way.length() * 0.125);
  // the turn takes longer the further the view has to turn: 2.5 s for a small turn, up to 5 s for a full turn round; the move starts when
  // the turn is nearly done, and the flight is longer by that much
  const look0 = controls.target.clone().sub(fromPos);
  const angle = look0.angleTo(view.target.clone().sub(fromPos));
  const turnMs = PATH_TURN + (PATH_TURN_MAX - PATH_TURN) * (angle / Math.PI);
  const moveAt = turnMs * 0.8;
  flight = { start: performance.now(), fromPos, fromTarget: controls.target.clone(), view, ms: ms + moveAt, path: true, bend: side, turnMs, moveAt };
  return flight;
}
let pathFrom = null; // the view before the trail: X goes back there
async function pathStart() {
  if (!pathList.length) pathList = await library.list();
  if (!pathList.length) return;
  tourEnd();
  pathFrom = { position: camera.position.clone(), target: controls.target.clone() };
  pathBar.hidden = false;
  pathIndex = -1;
  trackOnce("path-start");
  pathGo(0);
}
function pathEnd() {
  clearPathJump();
  library.leave();
  if (flight?.path) flight = null; // a flight under way stops where it is
  pathKeepSolar = false;
  pathBar.hidden = true;
  showRealPhoto(null);
}
// the X of the trail: the picture goes, the cards of the start come back, and the camera returns to where the trail began
function pathLeave() {
  pathEnd();
  hideExhibit();
  hideSgrA();
  hideCrab();
  setDockFolded(false);
  if (pathFrom) flyToView(pathFrom, 3000);
}
function pathTexts() {
  const tx = pathText();
  document.getElementById("dock-path-k").textContent = tx.kicker;
  document.getElementById("dock-path-t").textContent = tx.card;
  document.getElementById("dpath-read").textContent = tx.read;
  document.getElementById("dpath-prev").setAttribute("aria-label", tx.prev);
  document.getElementById("dpath-next").setAttribute("aria-label", tx.next);
  document.getElementById("dpath-close").setAttribute("aria-label", tx.close);
  pathBar.setAttribute("aria-label", tx.kicker);
  if (!pathBar.hidden && !pathJump) showPathStop();
}
document.getElementById("dock-path").addEventListener("click", pathStart);
// The card beside it: the step to learn next (learn.js, current), one click to My Universe on it. Hidden when everything is done.
const LEARN_CARD = { en: "Continue learning", de: "Weiterlernen", ja: "学びの続き", bg: "Продължи да учиш" };
let learnReady = false; // the learning paths are made further down; the first texts come before
function learnCardTexts() {
  const card = document.getElementById("dock-learn");
  const now = learnReady ? learn.current() : null;
  card.hidden = !now;
  if (!now) return;
  document.getElementById("dock-learn-k").textContent = `${LEARN_CARD[lang] ?? LEARN_CARD.en} · ${now.pos}`;
  document.getElementById("dock-learn-t").textContent = now.title;
  card.title = now.line;
  card.dataset.step = now.step;
}
document.getElementById("dock-learn").addEventListener("click", (e) => {
  track("dock-learn");
  const step = e.currentTarget.dataset.step;
  if (step) universe?.openLearnStep(step);
});
document.getElementById("dpath-prev").addEventListener("click", () => pathGo(pathIndex - 1));
document.getElementById("dpath-next").addEventListener("click", () => pathGo(pathIndex + 1));
document.getElementById("dpath-close").addEventListener("click", pathLeave);
// On a phone: a slim play and pause button under the bar, for the reading of the stop
const pathPlay = document.getElementById("dpath-play");
function drawPathPlay() {
  const on = isReading();
  pathPlay.textContent = on ? "■" : "▶";
  pathPlay.setAttribute("aria-label", on ? "Stop" : "Play");
}
pathPlay.addEventListener("click", () => {
  const e = pathList[pathIndex];
  if (!e || pathJump) return; // on the way: the story starts on arrival
  if (isReading()) library.leave();
  else library.read(e.id, true);
  setTimeout(drawPathPlay, 100);
});
setInterval(() => !pathBar.hidden && drawPathPlay(), 500);
document.getElementById("dpath-read").addEventListener("click", () => pathList[pathIndex] && (library.leave(), universe?.openDiscovery(pathList[pathIndex].id)));
buildPoints();
applyLanguage();
daily = await initDaily({
  getLang: () => lang,
  text: (key) => UI[lang][key],
  explore: (name) => {
    const place = resolvePlace(name);
    if (place) showPlace(place);
  },
  onAnswer: () => explorer?.emit("answer"),
  flightLabel: () => (FLIGHT_TEXT[lang] ?? FLIGHT_TEXT.en).start,
  startFlight: () => dayFlight?.start(),
});
explorer = initExplorer({
  getLang: () => lang,
  text: (key) => UI[lang][key],
  actions: { "d-answer": () => daily?.open(), "d-flight": () => dayFlight?.start() },
  openInUniverse: () => universe?.openCollection(),
  explore: (name) => {
    const place = resolvePlace(name);
    if (place) showPlace(place);
  },
});
journal = initJournal({
  getLang: () => lang,
  explorer,
  explore: (name) => {
    const place = resolvePlace(name);
    if (place) showPlace(place);
  },
  exists: (name) => !!resolvePlace(name),
  onChange: () => auth?.render(), // the dashboard of My Universe shows the journal
  onDeleteAll: () => (myStar?.forget(), birthSky?.forget()),
});
// "Your star": the host stars of the NASA list (the map can fly to them) and the named bright stars of the constellations (Hipparcos).
let hostList = null;
let namedList = null;
myStar = initMyStar({
  getLang: () => lang,
  hosts: () => (hostList ??= stars.filter((s) => s.planets.length).map((s) => ({ name: s.hostname, dist: s.dist_ly, planets: s.planets.length, teff: s.teff_missing ? null : s.st_teff }))),
  named: () => {
    if (!sky) return [];
    if (namedList) return namedList.map((s) => ({ ...s, constellation: s.figure ? sky.data.nameOf(s.figure, lang) : null }));
    const { stars: hip, constellations } = sky.data;
    const figureOf = new Map();
    for (const c of constellations) for (const id of new Set(c.lines.flat())) if (!figureOf.has(id)) figureOf.set(id, c);
    namedList = [];
    for (const [id, s] of Object.entries(hip)) {
      const name = sky.starName(id);
      if (name && s[2] != null) namedList.push({ name, dist: s[2], mag: s[3], figure: figureOf.get(id) ?? null });
    }
    return namedList.map((s) => ({ ...s, constellation: s.figure ? sky.data.nameOf(s.figure, lang) : null }));
  },
  // the colour of each planet for its small symbol, and the ring of Saturn
  planets: () => PLANETS.map((p) => ({ id: p.name, name: planetLabel(p.name), years: p.years, color: `#${p.color.toString(16).padStart(6, "0")}`, rings: p.name === "Saturn" })),
  explore: (name) => {
    const place = resolvePlace(name);
    if (place) showPlace(place);
  },
  onChange: () => auth?.render(),
});
// The lines of a constellation from the stars of the map: [[ra, dec, mag], ...] (a star without a position is left out), or null.
function figureLines(id) {
  const c = sky?.data.constellations.find((x) => x.id === id);
  if (!c) return null;
  return c.lines.map((line) => line.map((h) => sky.data.stars[h]).filter(Boolean).map((s) => [s[0], s[1], s[3]]));
}
// The pictures of the cards in the dock (dockart.js): the planet of the day, the nearest candidate, the constellation of the Sun today, the
// level. Drawn after the first flight, when the maps of the planets are loaded anyway.
function renderDock() {
  const target = daily?.entry ? resolvePlace(daily.entry.target) : null;
  const near = nearestCandidate();
  const today = new Date();
  drawDock({
    daily: target?.kind === "planet" ? { solar: target.name } : target?.kind === "exo" ? { temp: target.planet.pl_eqt } : null,
    near: near ? { temp: near.planet.pl_eqt, teff: near.star.teff_missing ? null : near.star.st_teff } : null,
    figure: figureLines(sunConstellation(today.getUTCMonth() + 1, today.getUTCDate())),
    level: explorer?.progress(),
  });
}
// The flight of the day: three stops built from the data of today (the discovery, the next event in the sky, and a place for the visitor).
dayFlight = initDailyFlight({
  getLang: () => lang,
  explore: (name) => {
    const place = resolvePlace(name);
    if (place) showPlace(place);
  },
  onDone: () => explorer?.emit("dailyFlight"),
  // a leg of the flight is a trip of the planner at the speed of light, like "Fly there" of a discovery (discoveryFly)
  travel: (from, to, arrived, aborted) => {
    const a = resolvePlace(from);
    const b = resolvePlace(to);
    if (!a || !b || realScale || placeLabel(a) === placeLabel(b)) return false;
    if (trip) clearTrip();
    planFrom.value = placeLabel(a);
    planTo.value = placeLabel(b);
    planSpeed.value = "c1";
    planSpeed.dispatchEvent(new Event("change"));
    afterTrip = () => {
      tripAbort = null;
      tripHud.hidden = true; // the card of the stop takes its place
      arrived();
    };
    planGo.click();
    if (!trip) return (afterTrip = null), false;
    tripAbort = aborted;
    return trip.distanceAu; // the length of the leg, for "You flew ..." at the end
  },
  cancelTravel: () => {
    tripAbort = null;
    if (trip) clearTrip();
  },
  stops: () => {
    const tx = FLIGHT_TEXT[lang] ?? FLIGHT_TEXT.en;
    const fmt = (x, d = 1) => x.toLocaleString(lang, { maximumFractionDigits: d, minimumFractionDigits: d });
    const isSolar = (name) => PLANETS.some((p) => p.name === name);
    const out = [];
    if (daily?.entry) {
      const e = daily.entry[lang] ?? daily.entry.en;
      out.push({ place: daily.entry.target, heading: tx.stopDaily, label: e.title, short: isSolar(daily.entry.target) ? solarName(daily.entry.target, lang) : daily.entry.target, text: e.text });
    }
    const next = skyEvents?.nextInfo();
    if (next) {
      const firstSentences = (next.text.match(/[^.!?。]+[.!?。]?/g) ?? [next.text]).slice(0, 2).join(" ");
      out.push({ place: "Earth", heading: tx.stopEvent, label: `${next.title} · ${next.countdown}`, short: next.title, text: `${tx.event(next.title, next.when)} ${firstSentences}` });
    }
    const day = daily?.day ?? 0;
    const mine = myStar?.current();
    if (mine) out.push({ place: mine.name, heading: tx.stopYours, label: mine.name, text: tx.star(mine.name, mine.year) });
    else {
      const candidates = [];
      for (const s of stars) for (const p of s.planets) if (p.habitable) candidates.push({ s, p });
      candidates.sort((a, b) => a.s.dist_ly - b.s.dist_ly);
      if (candidates.length) {
        const { s, p } = candidates[day % candidates.length];
        out.push({ place: p.pl_name, heading: tx.stopYours, label: p.pl_name, text: tx.candidate(p.pl_name, fmt(s.dist_ly), candidates.length) });
      }
    }
    return out.map((s) => ({ ...s, label: isSolar(s.label) ? solarName(s.label, lang) : s.label }));
  },
});
birthSky = initBirthSky({
  getLang: () => lang,
  nameOf: (id) => {
    const c = sky?.data.constellations.find((x) => x.id === id);
    return c ? sky.data.nameOf(c, lang) : id;
  },
  figure: figureLines,
  showFigure: (id) => atlas?.showFigure(id),
  onChange: () => auth?.render(),
  onDate: () => myStar?.reload(), // the date of birth brings the year of "your star"
});
// The learning paths (learn.js): every step speaks of the visitor (their age and their star, see mystar.js); a task goes to a place of the map
// or switches on the real scale.
let discoveries = null; // made once the catalogue is loaded, for the path Exoplanets
const learn = initLearn({
  getLang: () => lang,
  discoveriesFor: (step, onChange) => library?.forStep(step, onChange) ?? [],
  openDiscovery: (id) => universe?.openDiscovery(id),
  // the pieces of the atlas inside the steps of the constellations: the twelve figures in 3D, the flashcards (a figure shown counts as
  // a figure of the learning step, so that it goes again with the step)
  widget: (step, { first }) => {
    const used = () => (learnFigure = true);
    if (step === "zodSide") return atlas?.zodiacPicker(first[0], used) ?? null;
    if (step === "zodCards") return atlas?.zodiacCards(first, used) ?? null;
    return null;
  },
  explorer,
  personal: () => ({
    age: myStar?.age() ?? null,
    years: Object.fromEntries(PLANETS.map((p) => [p.name, p.years])),
    star: myStar?.current() ?? null,
    birthYear: myStar?.current()?.year ?? null,
    // the path of the names: the planets round the visitor's star (or round Proxima), as the NASA table names them
    // the path of the stars: the temperature (kelvin), radius (radii of the Sun) and type of a star, as the NASA table gives them
    starInfo: (host) => {
      const s = stars.find((x) => x.hostname === host);
      return s ? { teff: s.teff_missing ? null : s.st_teff, rad: s.rad_missing ? null : s.st_rad, spec: s.st_spectype || null, mass: s.st_mass > 0 ? s.st_mass : null } : null;
    },
    planetsOf: (host) => stars.find((s) => s.hostname === host)?.planets.map((p) => p.pl_name) ?? [],
    birthDate: storedBirthDate(), // the path of the constellations: the sign and the constellation of the Sun at the birth (only in this browser)
    figureInfo: (id) => {
      // the nearest and the farthest star of a figure, in light years (constellations.js)
      const info = sky?.data.info(id);
      return info?.nearest ? { near: info.nearest.dist, far: info.farthest.dist } : null;
    },
    discoveries: (discoveries ??= stars.flatMap((s) => s.planets.map((p) => [p.disc_year, p.discoverymethod, !!p.habitable]))), // year, method, candidate
  }),
  act: (task) => {
    if (task === "realScale") return realScale || setRealScale(true);
    if (task === "explanationScale") return realScale && setRealScale(false);
    if (task.startsWith("figure:")) return atlas?.showFigure(task.slice(7)); // a constellation in the sky
    if (task.startsWith("plan:")) {
      // the trip planner, from the Earth to the place
      planFrom.value = planetLabel("Earth");
      planTo.value = task.slice(5);
      planSpeed.value = "voyager"; // the speed of the step: Voyager 1
      planSpeed.dispatchEvent(new Event("change"));
      return togglePlanner(true);
    }
    if (task.startsWith("moon:")) return learnShow(task); // a moon of the Solar System
    const place = resolvePlace(task);
    if (place) showPlace(place);
  },
  // the picture of an open path or step: the camera flies there, My Universe stays open beside it
  show: (where) => learnShow(where),
  isRealScale: () => realScale,
  closePanel: () => auth?.close(),
});
// The picture of a learning path or step, or of a place named in its text (learn.js): the camera flies there, My Universe stays open beside
// it. A place is a name resolvePlace knows, "moon:<id>" or "view:neighborhood" (the lines of path 2).
// Framed views of the Solar System for the steps of path 1: how far the camera stands from the Sun (map units), seen from the usual
// direction. The orbits are squeezed (0.3 times the square root of the AU): Mercury 0.19, Mars 0.37, Neptune 1.64, Pluto 1.89.
const SOLAR_VIEWS = { "view:sun": 0.32, "view:inner": 0.95, "view:outer": 3.0, "view:solar": 3.9 };
// The moons of path 1: from behind Jupiter and a little to the side, Jupiter big with its moons round it and the Sun beside it in the
// background (the view the camera has after a trip out to Jupiter). Jupiter is chosen, as a click on it would do.
function moonsView() {
  const body = solar.bodies.find((b) => b.name === "Jupiter");
  selectBody(solar, body);
  const jupiter = body.mesh.getWorldPosition(new THREE.Vector3());
  const sun = solar.group.getWorldPosition(new THREE.Vector3());
  const r = body.mesh.geometry.parameters.radius * body.mesh.scale.x;
  const out = jupiter.clone().sub(sun).normalize(); // away from the Sun
  const side = out.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  const position = jupiter.clone().addScaledVector(out, r * 6).addScaledVector(side, r * 3).add(new THREE.Vector3(0, r * 1.2, 0));
  // look between Jupiter and the Sun, closer to Jupiter: Jupiter near the middle, the Sun at the edge
  const toJupiter = jupiter.clone().sub(position).normalize();
  const toSun = sun.clone().sub(position).normalize();
  return { position, target: position.clone().add(toJupiter.multiplyScalar(2.2).add(toSun).normalize().multiplyScalar(r * 6)) };
}
// "sky:<id>": the view from the Earth into a constellation, its figure drawn bright as in the atlas (constellations.js); the figure goes
// again when a step shows something else
let learnFigure = false;
function clearLearnFigure() {
  if (!learnFigure) return;
  learnFigure = false;
  // a task of the step may just have opened the atlas with its own figure: that one stays
  if (document.getElementById("atlas-panel").hidden) sky?.clearFocus();
}
function learnShow(where) {
  if (!document.getElementById("profile-panel").hidden && !panelFlew) {
    panelFlew = true;
    layoutView();
  }
  const viewName = where.startsWith("view:") ? where.slice(5) : null;
  const exhibitName = viewName && EXHIBITS[STAGE_VIEWS[viewName] ?? viewName] ? (STAGE_VIEWS[viewName] ?? viewName) : null;
  if (!exhibitName) hideExhibit();
  else {
    hideSgrA(); hideCrab(); clearLearnFigure();
    showExhibit(exhibitName);
    exhibit.model.userData.stage?.(viewName);
    if (!pathBar.hidden && pathList[pathIndex] && drift) drift.far = 0; // a new scene of the same stop: measure the distance again
    return;
  }
  if (where !== "view:sgrA") hideSgrA();
  if (where === "view:sgrA") return showSgrA();
  if (where !== "view:crab" && where !== "view:crabheart") hideCrab();
  if (where === "view:crab") return showCrab();
  if (where === "view:crabheart") return showCrab(true);
  const view = showNeighborhood(where === "view:neighborhood");
  if (view) return flyToView(view);
  if (where.startsWith("sky:")) {
    const views = !realScale && sky?.views(where.slice(4));
    if (!views) return;
    sky.focus(where.slice(4));
    learnFigure = true;
    return flyToView(views.earth);
  }
  clearLearnFigure();
  if (where === "view:moons" && !realScale) return flyToView(moonsView());
  if (SOLAR_VIEWS[where]) {
    showPlace({ kind: "star", star: SUN_POINT }); // the Solar System in view and Earth chosen, as for the Sun
    if (realScale) return;
    const centre = solar.group.getWorldPosition(new THREE.Vector3());
    return flyToView({ target: centre, position: centre.clone().add(VIEW_DIRECTION.clone().normalize().multiplyScalar(SOLAR_VIEWS[where])) });
  }
  if (where.startsWith("moon:")) {
    // a moon of the Solar System (a link in the text of a step)
    const id = where.slice(5);
    for (const body of solar.bodies) {
      const moon = body.moons?.find((m) => m.id === id);
      if (moon) return selectMoon(solar, body, moon);
    }
    return;
  }
  const place = resolvePlace(where);
  if (place) showPlace(place);
}
// SPACE DISCOVERIES, the library in the area Explore of My Universe (discoveries.js): a link of an entry flies to the map like the places
// in the texts of the learning steps (learnShow)
// A link of an entry ({ kind, id }) flown to softly, without motion blur: the blur pointed away from the camera while the camera also
// turned, and the short flights between the stages need none (removed in November 2026).
function discoveryShow(link) {
  learnShow(link.kind === "moon" ? `moon:${link.id}` : link.kind === "sky" ? `sky:${link.id}` : link.kind === "view" ? `view:${link.id}` : link.id);
}
// "Fly there": the trip of the planner from the Earth to the star of the place, at the speed of light (hyperspace, the real travel time in
// its box); done() a moment after the arrival. A place of the Solar System, a moon or a constellation has no such trip: a soft flight.
let afterTrip = null;
function discoveryFly(link, done) {
  tellOwnStory();
  if (trip) clearTrip(); // the box of an earlier trip goes
  const to = link.kind === "place" ? resolvePlace(link.id) : null;
  if (to && to.kind !== "planet" && !realScale) {
    planFrom.value = planetLabel("Earth");
    planTo.value = link.id;
    planSpeed.value = "c1";
    planSpeed.dispatchEvent(new Event("change"));
    afterTrip = done;
    planGo.click();
    if (trip) return;
    afterTrip = null; // the planner found no trip: fly softly instead
  }
  discoveryShow(link);
  // a gentle flight; the story begins when the camera has arrived (or the visitor takes the view over), not on the way
  if (flight && !REDUCED_MOTION) flight.ms = Math.max(flight.ms ?? 0, 5200);
  const mine = flight;
  clearInterval(arrivalWait);
  arrivalWait = setInterval(() => {
    if (mine && flight === mine) return;
    clearInterval(arrivalWait);
    if (!flight) done(); // another flight began instead: this story is not wanted any more
  }, 200);
}
let arrivalWait = 0;
// the audio button at the top: whether a discovery is read aloud after the flight to it (speak.js)
const voiceButton = document.getElementById("voice-button");
const VOICE_LABEL = {
  en: ["Reading aloud: on", "Reading aloud: off"],
  de: ["Vorlesen: an", "Vorlesen: aus"],
  ja: ["読み上げ：オン", "読み上げ：オフ"],
  bg: ["Четене на глас: вкл.", "Четене на глас: изкл."],
};
function drawVoiceButton() {
  const on = autoVoice();
  const label = (VOICE_LABEL[lang] ?? VOICE_LABEL.en)[on ? 0 : 1];
  voiceButton.textContent = on ? "🔊" : "🔇";
  voiceButton.title = label;
  voiceButton.setAttribute("aria-label", label);
  voiceButton.setAttribute("aria-pressed", String(on));
}
voiceButton.addEventListener("click", () => {
  setAutoVoice(!autoVoice());
  if (!autoVoice()) stopSpeaking();
  drawVoiceButton();
});
voiceButton.addEventListener("pointerenter", drawVoiceButton); // the language may have changed since
drawVoiceButton();

// The top bar: sound, search, My Universe (a round button on a phone) and the menu. The time-lapse, which stood under the title, is in the
// menu.
const TOPBAR = {
  en: { search: "Search", about: "About this page", home: "Back to the overview", time: "Time-lapse" },
  de: { search: "Suchen", about: "Über die Seite", home: "Zur Übersicht", time: "Zeitraffer" },
  ja: { search: "検索", about: "このページについて", home: "全体表示に戻る", time: "時間の速さ" },
  bg: { search: "Търсене", about: "За страницата", home: "Към общия изглед", time: "Ускорено време" },
};
const searchButton = document.createElement("button");
searchButton.id = "search-button";
searchButton.type = "button";
searchButton.textContent = "🔍";
searchButton.setAttribute("aria-controls", "search-panel");
const searchPanel = document.createElement("div");
searchPanel.id = "search-panel";
searchPanel.hidden = true;
searchPanel.append(document.getElementById("search-box"));
document.body.append(searchButton, searchPanel);
searchButton.addEventListener("click", () => {
  const show = searchPanel.hidden;
  closeOthers("search");
  searchPanel.hidden = !show;
  if (!show) return;
  searchInput.focus();
  runSearch();
  library.list().then((list) => {
    discoveryList = list;
    if (searchInput.value.trim().length >= 2) runSearch();
  });
});
searchResults.addEventListener("click", (e) => e.target.closest("button") && setTimeout(() => (searchPanel.hidden = true), 0));
searchInput.addEventListener("keydown", (e) => e.key === "Escape" && (searchPanel.hidden = true));
const timeTitle = Object.assign(document.createElement("p"), { className: "hint" });
const settingsMenu = document.getElementById("settings-title").parentElement;
settingsMenu.append(timeTitle, document.getElementById("clock"));
// The language stands first in the settings of the menu: it was at the bottom of a tab of My Universe, where nobody looked for it.
settingsMenu.querySelector("summary").after(document.getElementById("lang"));
// The menu has three rows: tools, settings, about the page. The lists of the Solar System, the habitable worlds and the named stars are not
// shown there any more: the search finds them, and a planet is chosen by tapping it.
for (const id of ["solar-title", "habitable-title", "stars-title"]) document.getElementById(id).parentElement.classList.add("in-search");
const aboutMenu = Object.assign(document.createElement("details"), { className: "menu" });
const aboutTitle = document.createElement("summary");
aboutMenu.append(aboutTitle, document.getElementById("hints-title").parentElement, document.getElementById("credits-title").parentElement, document.getElementById("feedback-link").parentElement);
infoPanel.prepend(document.getElementById("tools-menu"));
infoPanel.append(settingsMenu, aboutMenu);
const homeRow = Object.assign(document.createElement("button"), { type: "button", id: "menu-home" });
homeRow.addEventListener("click", () => {
  toggleInfo(false);
  goHome();
});
infoPanel.prepend(homeRow);
settingsMenu.open = false;
function drawTopBar() {
  const tx = TOPBAR[lang] ?? TOPBAR.en;
  searchButton.setAttribute("aria-label", tx.search);
  searchButton.title = tx.search;
  aboutTitle.textContent = tx.about;
  homeRow.textContent = `⌂ ${tx.home}`;
  timeTitle.textContent = tx.time;
}
drawTopBar();
langSelect.addEventListener("change", drawTopBar);
// The user test (usertest.js): behind the "Test" button beside the sound button, and at once with ?test=1. It gets what it needs to see
// whether a task was done. Who finished it does not see the button any more.
const TEST_LABEL = { en: ["Test", "Test this page"], de: ["Test", "Die Seite testen"], ja: ["テスト", "このページをテストする"], bg: ["Тест", "Изпробвай страницата"] };
const testButton = Object.assign(document.createElement("button"), { id: "test-button", type: "button" });
const drawTestButton = () => {
  const [label, hint] = TEST_LABEL[lang] ?? TEST_LABEL.en;
  testButton.textContent = label;
  testButton.title = hint;
  testButton.setAttribute("aria-label", hint);
};
drawTestButton();
langSelect.addEventListener("change", drawTestButton);
try {
  testButton.hidden = !!localStorage.getItem("usertest-done");
} catch {}
document.body.append(testButton);
const startUserTest = () => {
  if (document.querySelector(".ut:not([hidden])")) return; // it is open already
  document.querySelector(".ut")?.remove();
  closeOthers("test");
  import("./usertest.js").then(({ initUserTest }) =>
    initUserTest({
      lang: () => lang,
      setLang: (value) => {
        if (lang === value) return;
        langSelect.value = value;
        langSelect.dispatchEvent(new Event("change"));
      },
      atPlanet: (name) => closeup && current?.planet?.pl_name === name,
      atOverview: () => !closeup && !!current?.star?.solarSystem,
      overview: () => goHome(),
      showMars: () => {
        showSystem(EARTH.star, { pl_name: "Mars", solarOther: true });
        selectBody(solar, solar.bodies.find((b) => b.name === "Mars"));
        updateCloseupButton();
      },
      finished: () => {
        testButton.hidden = true;
        try {
          localStorage.setItem("usertest-done", "1");
        } catch {}
      },
      enter: () => {
        if (window.__hero?.open) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      },
      closeWindows: () => {
        closeOthers("test");
        toggleInfo(false);
        if (!document.getElementById("sky-panel").hidden) document.getElementById("sky-close").click();
      },
    })
  );
};
testButton.addEventListener("click", startUserTest);
if (new URLSearchParams(location.search).has("test")) startUserTest();
extras = initExtras({
  THREE,
  shapedSphere,
  getLang: () => lang,
  scene,
  camera,
  controls,
  voyagerPath: () => ORBITS.spacecraft.find((s) => s.name === "Voyager 1").path,
  restartAt: (t) => exhibit && (exhibit.start = performance.now() / 1000 - t),
});
const library = initDiscoveries({
  getLang: () => lang,
  fly: discoveryFly,
  show: discoveryShow,
  openStep: (step) => universe?.openLearnStep(step),
  stepTitle: (step) => (LEARN_TEXT[lang] ?? LEARN_TEXT.en).steps[step]?.title,
  closePanel: () => auth?.close(),
  openEntry: (id) => universe?.openDiscovery(id),
  // after the birth of a planet, told to the end, back to the view of the Solar System
  finished: (id) => id === "pds-70-b" && setTimeout(goHome, 2500),
});
universe = initUniverse({
  getLang: () => lang,
  starsWithin: (ly) => (stars.length ? stars.filter((s) => s.dist_ly > 0 && s.dist_ly <= ly && s.planets.length).length : null),
  learn,
  discoveries: library,
  explorer,
  daily,
  flight: dayFlight,
  journal,
  myStar,
  birthSky,
  explore: (name) => {
    const place = resolvePlace(name);
    if (place) showPlace(place);
  },
  diveTo: approachPlanet,
  diveLeave: () => releaseApproach(true),
  // what the map knows of a place, for the cards of My Universe
  describe: (name) => {
    const place = resolvePlace(name);
    if (!place) return null;
    if (place.kind === "planet") {
      const p = SOLAR_BODIES.find((x) => x.name === place.name);
      return { kind: "solar", id: p.name, name: planetLabel(p.name), color: `#${p.color.toString(16).padStart(6, "0")}`, au: p.au };
    }
    if (place.kind === "exo") return { kind: "exo", name: place.planet.pl_name, dist: place.star.dist_ly, temp: place.planet.pl_eqt ?? null };
    if (place.star === SUN_POINT) return { kind: "sun", name: sunLabel(), teff: 5772 };
    return { kind: "star", name: place.star.hostname, dist: place.star.dist_ly, planets: place.star.planets.length, teff: place.star.teff_missing ? null : place.star.st_teff };
  },
  openSky: () => skyEvents?.open(),
  openAtlas: () => atlas?.open(),
  openZoneQuiz: () => zoneGame?.open(),
  openPanel: () => auth?.open(),
  closePanel: () => auth?.close(),
});
auth = initAuth({ getLang: () => lang, explorer, universe });
learnForPlace = learn.forPlace;
learnReady = true;
learnCardTexts();
if (lastStory) showStoryLearn(lastStory.star, lastStory.planet); // a story shown before the learning paths were ready
universe.setOnChange(() => auth.render());
// the level ring on the card of the missions, drawn again when the XP change
{
  let shown = "";
  explorer.onRender(() => {
    const pr = explorer.progress();
    if (`${pr.level}:${pr.xp}` === shown) return;
    shown = `${pr.level}:${pr.xp}`;
    drawLevel(pr);
  });
}
skyEvents = await initEvents({
  getLang: () => lang,
  explore: (name) => {
    const place = resolvePlace(name);
    if (place) showPlace(place);
  },
});
startSessionStats();
startTechStats();
trackShareArrival();
if (daily.answered()) explorer.emit("answer"); // answered before the missions were opened, or in an earlier visit of the day
zoneGame = initZoneGame({
  getStars: () => stars,
  zoneAu,
  getLang: () => lang,
  explore: (name) => {
    const place = resolvePlace(name);
    if (place) showPlace(place, false, true); // the whole system, with the green zone in view
  },
  onEnd: (score) => {
    explorer?.emit("zoneGame");
    if (score >= 4) explorer?.emit("zoneWin");
  },
});
applyWelcomeTexts(); // the card of the day is known now
sky = await initConstellations({ scene, getLang: () => lang, toMap: (x, y, z, out) => toMapPosition({ x, y, z }, out) });
showSkyState();
atlas = initAtlas({
  getSky: () => sky,
  getLang: () => lang,
  speechLang: () => UI[lang].speech,
  unit: () => UI[lang].lightYears,
  flyTo: flyToView,
  panTo: panToPoint,
  goToHost,
  onVisit: (id) => explorer?.emit("constellation", id),
  onQuizEnd: () => explorer?.emit("atlasQuiz"),
});
document.getElementById("atlas-open").addEventListener("click", () => atlas.open());
// The card "Sternzeichen" in the dock opens the learning panel (flashcards, quizzes, the view in 3D).
document.getElementById("dock-games").addEventListener("click", () => atlas?.open());
document.getElementById("atlas-open").textContent = (ATLAS_TEXT[lang] ?? ATLAS_TEXT.en).button;
// On a phone the sheets at the bottom (atlas, zone quiz) cover the picture. A tap on the bar at the top or on the title pushes the sheet down so
// that only its title stays; another tap brings it back up. Opening a sheet always shows it whole.
for (const id of ["atlas-panel", "zone-panel", "profile-panel"]) {
  const panel = document.getElementById(id);
  const title = panel.querySelector("h2");
  const handle = document.createElement("button");
  handle.type = "button";
  handle.className = "sheet-toggle";
  handle.setAttribute("aria-labelledby", title.id);
  handle.setAttribute("aria-expanded", "true");
  panel.prepend(handle);
  const toggleSheet = () => {
    const down = panel.classList.toggle("sheet-down");
    handle.setAttribute("aria-expanded", String(!down));
    layoutView();
  };
  handle.addEventListener("click", toggleSheet);
  title.addEventListener("click", () => innerWidth <= 640 && toggleSheet());
  panel.addEventListener("transitionend", (e) => e.target === panel && layoutView());
  new MutationObserver(() => {
    layoutView(); // the picture makes room for the panel, or takes the room back
    syncBodyBar();
    if (panel.hidden) return panel.id === "profile-panel" && (learn?.stop(), learnCardTexts(), showNeighborhood(false), clearLearnFigure()); // closed: a step read aloud stops too, the lines and the figure go
    panel.classList.remove("sheet-down");
    handle.setAttribute("aria-expanded", "true");
  }).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
}
// The shaders of the scene are translated now, while the welcome card is on screen, and where the browser can (KHR_parallel_shader_compile)
// beside the drawing instead of in its way. Before, the painted planets (SOLAR_LOOK_FRAGMENT) were translated the moment they first came
// into view, and the page stood still for seconds (about 8 s measured in Chrome on Windows). A hidden exoplanet joins them, so that the
// first visit of another system does not stop the page either; three.js compiles hidden objects too. The scene is drawn into the buffer of
// the bloom (composer), not onto the canvas, and the shaders depend on that (colour space, tone mapping): they are made for that buffer.
// They also depend on the number of lights in view. Far from the Sun (the start, the other stars) the light of the Solar System is out of
// view: the sky, the Sun and the stars are made for that, and everything for its light.
const warmPlanet = new THREE.Mesh(new THREE.SphereGeometry(0.001, 8, 6), planetMaterial({ name: "warm-up", type: "rocky", temp: 288 }));
warmPlanet.visible = false;
{
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(composer.readBuffer);
  scene.remove(solar.group); // without the light of the Solar System
  scene.add(warmPlanet);
  const far = renderer.compileAsync(scene, camera);
  // The sky and the Sun are on screen from the first frame. Drawn before their shaders are ready, the page would wait for them (about
  // 2 s each); so they come in when ready, while the welcome card is still up, and the card's animation runs smoothly.
  const showSky = () => ((skyReady = true), (milkyWay.visible = skyWanted));
  const showSun = () => (sunReady = true);
  renderer.compileAsync(milkyWay, camera, scene).catch(() => {}).finally(showSky);
  renderer.compileAsync(sun, camera, scene).catch(() => {}).finally(showSun);
  setTimeout(() => (skyReady || showSky(), sunReady || showSun()), 8000); // never without them, whatever happens to the translation
  scene.remove(warmPlanet);
  scene.add(solar.group);
  const near = renderer.compileAsync(scene, camera); // with it, everything (the sky and the Sun are seen in its light too)
  renderer.setRenderTarget(before);
  Promise.all([far, near]).catch(() => {}); // a shader that fails is reported when it is drawn, as before
}
animate();
// The first visit: a card with three things to try, and a line at the bottom that says how to move. The start is the Solar System with
// Earth in view, reached in a slow flight, so there is something to look at behind the card.
// The nearest planet that the catalogue calls a candidate, for the card of the start screen.
function nearestCandidate() {
  let best = null;
  for (const star of stars) {
    for (const planet of star.planets) {
      if (planet.habitable && (!best || star.dist_ly < best.star.dist_ly)) best = { star, planet };
    }
  }
  return best;
}
function applyWelcomeTexts() {
  const t = UI[lang];
  const set = (id, value) => (document.getElementById(id).textContent = value);
  const [h1, h2, h3] = t.welcomeHead;
  set("wl-h1", h1);
  set("wl-h2", h2);
  set("wl-h3", h3);
  set("welcome-text", t.welcomeText);
  // The dock at the bottom of the map holds the same three cards in a smaller form.
  const near = nearestCandidate();
  set("info-button", INFO_LABEL[lang] ?? INFO_LABEL.en);
  set("dock-daily-k", t.welcomeDailyKicker);
  set("dock-daily-t", daily ? (daily.entry[lang] ?? daily.entry.en).title : "");
  set("tour-k", t.tourKicker);
  set("tour-quiz", (ZONE_TEXT[lang] ?? ZONE_TEXT.en).button);
  document.getElementById("tour-quiz").title = (ZONE_TEXT[lang] ?? ZONE_TEXT.en).hint;
  zoneGame?.render();
  document.getElementById("tour-prev").setAttribute("aria-label", t.tourPrev);
  document.getElementById("tour-next").setAttribute("aria-label", t.tourNext);
  document.getElementById("tour-close").setAttribute("aria-label", t.tourClose);
  showTourStop();
  set("dock-near-k", t.welcomeNear);
  pathTexts();
  learnCardTexts();
  set("dock-games-k", t.zodiacKicker);
  set("dock-games-t", t.zodiacCardTitle);
  set("dock-near-t", near ? `${near.planet.pl_name} · ${near.star.dist_ly.toFixed(1)} ${t.lightYears}` : "");
  set("dock-plan-k", TRAVEL_UI[lang].title);
  set("dock-plan-t", t.welcomePlan);
  document.getElementById("dock-toggle").setAttribute("aria-label", t.dockToggle);
  hintLine.textContent = TOUCH ? t.hintLineTouch : t.hintLine;
}
// The line on how to move shows on the first visits only: once it was used (a drag, a scroll, a key), it does not come again.
function showHintLine() {
  try {
    if (localStorage.getItem("hint-done")) return;
  } catch {
    // storage blocked: shown, as on a first visit
  }
  hintLine.hidden = false;
  const hide = (e) => {
    hintLine.hidden = true;
    for (const name of ["pointerdown", "wheel", "keydown"]) window.removeEventListener(name, hide);
    if (!e) return; // only shown long enough: it may come again
    try {
      localStorage.setItem("hint-done", "1");
    } catch {
      // not remembered
    }
  };
  for (const e of ["pointerdown", "wheel", "keydown"]) window.addEventListener(e, hide, { once: true });
  setTimeout(hide, 20000);
}
function closeWelcome() {
  if (welcome.hidden) return;
  welcome.hidden = true;
  showHintLine();
  setTimeout(() => {
    // no welcome card at the first visit (it asked for name and date of birth over the map before one had seen anything): My Universe
    // asks for both under "Make it yours". universe.maybeOnboard() brings the card back.
    // the link of a shared certificate leads into its learning path; the address loses the parameter, a reload starts as usual
    // the same for the link of a discovery (?d=<id>): My Universe opens on it
    const params = new URLSearchParams(location.search);
    const path = params.get("learn");
    const discovery = params.get("d");
    if (!path && !discovery) return;
    if (path) universe?.openLearnPath(path);
    else universe?.openDiscovery(discovery);
    params.delete("learn");
    params.delete("d");
    const rest = params.toString();
    history.replaceState(history.state, "", `${location.pathname}${rest ? `?${rest}` : ""}${location.hash}`);
  }, 800);
}
// What is used in the dock: only the name of the button is counted (see stats.js).
for (const id of ["dock-daily", "dock-near", "dock-games", "dock-sky", "dock-plan", "dock-log"]) {
  document.getElementById(id).addEventListener("click", () => track(id));
}
// The dock: the same actions as the cards of the start screen. It can be folded, and stays folded for the next visit.
const dock = document.getElementById("dock");
function setDockFolded(folded) {
  dock.classList.toggle("folded", folded);
  document.getElementById("dock-toggle").setAttribute("aria-expanded", String(!folded));
  try {
    localStorage.setItem("dock", folded ? "folded" : "open");
  } catch {
    // not remembered
  }
}
try {
  if (localStorage.getItem("dock") === "folded") setDockFolded(true);
} catch {
  // storage blocked, the dock starts open
}
document.getElementById("dock-toggle").addEventListener("click", () => setDockFolded(!dock.classList.contains("folded")));
// The tour of the habitable candidates: the system of each one, from the nearest to the farthest, with the green zone in view. The arrows go
// on and back round, and what is looked at counts for the missions like any other visit.
function showTourStop() {
  if (tourBar.hidden || !tourList.length) return;
  const { star, planet } = tourList[tourIndex];
  const t = UI[lang];
  document.getElementById("tour-name").textContent = planet.pl_name;
  document.getElementById("tour-info").textContent = `${tourIndex + 1} / ${tourList.length} · ${star.dist_ly.toFixed(1)} ${t.lightYears}`;
}
let tourAnimStar = null; // the system of the stop before
function tourGo(i) {
  clearCues();
  peekEnd(false);
  habCards.hide();
  tourIndex = (i + tourList.length) % tourList.length;
  if (tourIndex === tourList.length - 1) trackOnce("tour-complete");
  const place = resolvePlace(tourList[tourIndex].planet.pl_name);
  if (place) showPlace(place, false, true); // the whole system, so that the green zone is in view
  const sameSystem = tourAnimStar === tourList[tourIndex].star;
  tourAnimStar = tourList[tourIndex].star;
  tourAnim = REDUCED_MOTION ? null : { phase: "wait", hold: sameSystem ? TOUR_HOLD_SAME : TOUR_HOLD };
  showTourStop();
  track("tour-step");
}
function tourStart() {
  tourList = stars.flatMap((star) => star.planets.filter((p) => p.habitable).map((planet) => ({ star, planet }))).sort((a, b) => a.star.dist_ly - b.star.dist_ly);
  if (!tourList.length) return;
  tourBar.hidden = false;
  tourGo(0);
}
function tourEnd() {
  clearCues();
  peekEnd(false);
  habCards.hide();
  tourAnim = null;
  tourAnimStar = null;
  tourBar.hidden = true;
}
document.getElementById("tour-prev").addEventListener("click", () => tourGo(tourIndex - 1));
document.getElementById("tour-next").addEventListener("click", () => tourGo(tourIndex + 1));
document.getElementById("tour-close").addEventListener("click", tourEnd);
// The quiz button of the tour pulses until the quiz has been opened once (remembered), so that it is found.
const quizButton = document.getElementById("tour-quiz");
try {
  quizButton.classList.toggle("fresh", localStorage.getItem("zone-seen") !== "1");
} catch {
  quizButton.classList.add("fresh");
}
function openQuiz() {
  quizButton.classList.remove("fresh");
  try {
    localStorage.setItem("zone-seen", "1");
  } catch {
    // not remembered
  }
  zoneGame?.open();
}
quizButton.addEventListener("click", openQuiz);
document.getElementById("dock-near").addEventListener("click", tourStart);
{
  // The start is not a visit: the missions and the history do not count it.
  const keep = explorer;
  explorer = null;
  showSystem(EARTH.star, EARTH.planet);
  explorer = keep;
  explorer?.showing(EARTH.planet.pl_name); // the star and the note in the info panel work for the Earth too
}
if (flight) flight.ms = 3200;
// The first flight starts when the pictures (the planets, the Milky Way) are loaded AND on the graphics card. A picture of 4096 by 2048 points
// that is handed over in the middle of the flight makes the picture stop for a moment, so they are handed over now, behind the loading screen.
// The slogan shows for five seconds (the animation of the page, see #welcome in style.css), then the line at the bottom says how to move. The
// animation ends it, so a slow start does not cut it short; the timer is only for a browser that does not run it.
{
  const intro = flight;
  if (intro) {
    intro.hold = true;
    intro.blur = true; // only the first flight has the soft motion blur (the other flights looked artificial with it)
  }
  const picturesLoaded = Promise.race([
    Promise.all(startupPictures),
    new Promise((resolve) => setTimeout(resolve, 5000)), // a slow connection does not keep the visitor from the map
  ]);
  picturesLoaded.then(() => {
    try {
      scene.traverse((o) => {
        for (const material of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
          for (const v of [material.map, ...Object.values(material.uniforms ?? {}).map((u) => u.value)]) if (v?.isTexture && v.image) renderer.initTexture(v);
        }
      });
    } catch (error) {
      console.warn(error); // the flight starts anyway
    }
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      document.getElementById("loading")?.classList.add("done");
      trackLoadTime(performance.now());
      const go = (choice) => {
        if (intro) {
          intro.hold = false;
          intro.start = performance.now();
        }
        if (choice?.startsWith("tab:")) {
          // a button of the first screen that leads to an area: the panel of the universe, open at that area (Learn, Simulations, ...)
          document.getElementById("account-button")?.click();
          setTimeout(() => document.querySelector(`.uni-tab[data-area="${choice.slice(4)}"]`)?.click(), 300);
          return;
        }
        // the stations of Entwurf B (draftb.js): a learning path, a view of the map, an entry of the library
        if (choice?.startsWith("path:")) return universe?.openLearnPath(choice.slice(5));
        if (choice?.startsWith("view:")) return learnShow(choice);
        if (choice?.startsWith("find:")) return universe?.openDiscovery(choice.slice(5));
        if (choice) return; // the first screen already said the slogan
        welcome.hidden = false;
        welcome.addEventListener("animationend", closeWelcome);
        setTimeout(closeWelcome, 12000);
      };
      // the first screen (hero.js), if it is shown: the first flight waits until the visitor chooses
      if (window.__hero) window.__hero.closed.then(go); // (also when the visitor chose before the map was ready)
      else go(null);
    };
    requestAnimationFrame(() => requestAnimationFrame(start)); // after two frames with the pictures
    setTimeout(start, 600); // a page in the background draws no frames
  });
}
// The two star layers are on by default (they load in the background); the deep layer is not offered on touch devices. They start after the
// first flight: a layer that arrives in the middle of it is handed to the graphics card in one go, and the flight stops for a moment.
{
  const giveUp = performance.now() + 10000; // a visitor who keeps flying does not wait for ever
  const timer = setInterval(() => {
    if (flight && performance.now() < giveUp) return;
    clearInterval(timer);
    openLateLoads(); // the big pictures of the planets and of the Milky Way first,
    setTimeout(renderDock, 8000); // the pictures of the dock from them
    setTimeout(fadeRingIn, 12000); // the ring, if the stars have not brought it yet (the layer is off, or slow)
    setTimeout(() => {
      if (!gaiaOn) gaiaButton.click(); // then the star layers
      if (!IS_MOBILE) setTimeout(() => !deepOn && deepButton.click(), 1500); // one after the other, so that the uploads do not meet
    }, 4000);
  }, 250);
}
