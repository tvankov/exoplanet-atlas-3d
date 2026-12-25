// The first screen: the Earth from space, large, with its thin blue air lit by the Sun at the horizon, the stars behind, one sentence and two
// buttons. It stands in front of the map until the visitor chooses; the first flight of the map waits for it (main.js reads window.__hero).
// It is its own module with its own style sheet (hero.css), loaded before main.js in index.html, so that it shows at once and so that the page
// goes back to how it was by removing that one line (the state before it is the git tag "vor-hero").
// The picture of the Earth: NASA Blue Marble (textures/earth_day.jpg, earth_lights.jpg, earth_clouds.jpg, see the README). The light is drawn
// as it falls: day where the Sun shines, the lights of the cities on the night side, the air glowing at the edge.
import * as THREE from "three";
import { createMusic } from "./music.js";

const TEXT = {
  en: {
    title: "The universe is waiting to be discovered.",
    sub: "Discover alien worlds and explore the universe yourself.",
    explore: "Explore the universe",
    learn: "Start a learning journey",
    credit: "The Earth: NASA Earth Observatory (Blue Marble, Black Marble)",
    credits: ["Image credits", "Close"],
    film: "Watch the intro again",
    more: "More below",
    moreLabel: "Four ways to explore",
    music: ["Music", "Music off"],
    worldsTitle: "Four ways to experience the universe.",
    worldsSub: "Discover, understand, experiment and find your place in the cosmos.",
    worlds: {
      explore: ["Discover", "Travel through the Solar System and discover planets, moons, stars, galaxies and fascinating cosmic phenomena.", "Discover the universe"],
      learn: ["Learn", "Understand the science behind the universe. Discover how things connect and grow your knowledge step by step.", "Start the journey of knowledge"],
      sims: ["Simulations", "Build rockets, design space stations, explore alien worlds and experiment with the laws of the universe.", "Experiment yourself"],
      self: ["Me in the universe", "Discover where you are in the universe, how large the cosmos is and what dimensions surround us.", "Discover my place"],
    },
    pictures: "Pictures: Jupiter and the Earth drawn from NASA maps; the Milky Way: ESO/S. Brunier (CC BY 4.0); the island of the Rocket Engineer.",
  },
  de: {
    title: "Das Universum wartet darauf, entdeckt zu werden.",
    sub: "Entdecke fremde Welten und erforsche das Universum selbst.",
    explore: "Universum erkunden",
    learn: "Lernreise starten",
    credit: "Die Erde: NASA Earth Observatory (Blue Marble, Black Marble)",
    credits: ["Bildnachweise", "Schließen"],
    film: "Intro nochmal ansehen",
    more: "Weiter unten",
    moreLabel: "Vier Wege entdecken",
    music: ["Musik", "Musik aus"],
    worldsTitle: "Vier Wege, das Universum zu erleben.",
    worldsSub: "Entdecke, verstehe, experimentiere und finde deinen Platz im Kosmos.",
    worlds: {
      explore: ["Entdecken", "Reise durch das Sonnensystem und entdecke Planeten, Monde, Sterne, Galaxien und faszinierende kosmische Phänomene.", "Universum entdecken"],
      learn: ["Lernen", "Verstehe die Wissenschaft hinter dem Universum. Entdecke Zusammenhänge und erweitere dein Wissen Schritt für Schritt.", "Wissensreise beginnen"],
      sims: ["Simulationen", "Baue Raketen, entwickle Raumstationen, erforsche fremde Welten und experimentiere mit den Gesetzen des Universums.", "Selbst experimentieren"],
      self: ["Ich im Universum", "Entdecke, wo du dich im Universum befindest, wie groß der Kosmos ist und welche Dimensionen uns umgeben.", "Meinen Platz entdecken"],
    },
    pictures: "Bilder: Jupiter und Erde aus NASA-Karten gezeichnet; die Milchstraße: ESO/S. Brunier (CC BY 4.0); die Insel der Raketen-Werkstatt.",
  },
  ja: {
    title: "宇宙は、発見されるのを待っている。",
    sub: "未知の世界を見つけ、宇宙を自分で探検しよう。",
    explore: "宇宙を探検する",
    learn: "学びの旅を始める",
    credit: "地球：NASA Earth Observatory（Blue Marble、Black Marble）",
    credits: ["画像クレジット", "閉じる"],
    film: "イントロをもう一度見る",
    more: "下へ続く",
    moreLabel: "4つの楽しみ方",
    music: ["音楽", "音楽を止める"],
    worldsTitle: "宇宙を体験する4つの方法。",
    worldsSub: "見つけて、理解して、実験して、宇宙の中の自分の居場所を見つけよう。",
    worlds: {
      explore: ["発見する", "太陽系を旅して、惑星、衛星、恒星、銀河、そして魅力的な宇宙の現象を見つけよう。", "宇宙を発見する"],
      learn: ["学ぶ", "宇宙の背後にある科学を理解しよう。つながりを見つけ、一歩ずつ知識を広げよう。", "知識の旅を始める"],
      sims: ["シミュレーション", "ロケットを作り、宇宙ステーションを設計し、未知の世界を探検し、宇宙の法則で実験しよう。", "自分で実験する"],
      self: ["宇宙の中の私", "宇宙の中で自分がどこにいるのか、宇宙がどれほど大きいのか、私たちを囲む広がりを知ろう。", "自分の居場所を見つける"],
    },
    pictures: "画像：木星と地球はNASAの地図から描画、天の川：ESO/S. Brunier（CC BY 4.0）、ロケット工房の島。",
  },
  bg: {
    title: "Вселената чака да бъде открита.",
    sub: "Открий непознати светове и изследвай Вселената сам.",
    explore: "Изследвай Вселената",
    learn: "Започни учебно пътешествие",
    credit: "Земята: NASA Earth Observatory (Blue Marble, Black Marble)",
    credits: ["Източници на изображенията", "Затвори"],
    film: "Гледай интрото отново",
    more: "Още по-долу",
    moreLabel: "Четири пътя",
    music: ["Музика", "Спри музиката"],
    worldsTitle: "Четири начина да преживееш Вселената.",
    worldsSub: "Откривай, разбирай, експериментирай и намери своето място в космоса.",
    worlds: {
      explore: ["Открий", "Пътувай през Слънчевата система и открий планети, луни, звезди, галактики и удивителни космически явления.", "Открий Вселената"],
      learn: ["Учи", "Разбери науката зад Вселената. Откривай връзките и разширявай знанията си стъпка по стъпка.", "Започни пътешествието на знанието"],
      sims: ["Симулации", "Строй ракети, проектирай космически станции, изследвай непознати светове и експериментирай със законите на Вселената.", "Експериментирай сам"],
      self: ["Аз във Вселената", "Открий къде се намираш във Вселената, колко голям е космосът и какви измерения ни заобикалят.", "Открий моето място"],
    },
    pictures: "Снимки: Юпитер и Земята, нарисувани по карти на NASA; Млечният път: ESO/S. Brunier (CC BY 4.0); островът на Ракетната работилница.",
  },
};

// The same choice of language as main.js: the saved one, else the browser's.
function pageLang() {
  let saved = null;
  try {
    saved = localStorage.getItem("lang");
  } catch {}
  return saved in TEXT ? saved : ["de", "ja", "bg"].find((l) => navigator.language?.startsWith(l)) ?? "en";
}

// Not in front of a link to a place (a discovery, a star): that visitor came for it. ?hero=0 turns it off, ?hero=1 on.
function wanted() {
  const q = new URLSearchParams(location.search);
  if (q.get("hero") === "0") return false;
  if (q.get("hero") === "1") return true;
  if (location.hash.length > 1) return false;
  return [...q.keys()].every((k) => ["v", "dev", "lang", "hero", "film", "neu", "entwurf"].includes(k));
}

const REDUCED = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// A large screen gets the sharp maps (4096 pixels across: NASA Blue Marble Next Generation, July 2004, and Black Marble 2016); a phone keeps
// the small ones (2048), which load faster and are sharp enough there. The clouds exist only at 2048.
const SHARP = Math.min(screen.width, screen.height) >= 700;
// a wide desktop screen shows everything at once: the four worlds as a row of small cards at the bottom of the first screen (the same
// rule as in hero.css)
const ONE_SCREEN = "(min-width: 1000px) and (min-height: 620px) and (min-aspect-ratio: 5/4)";
// a tall screen (a phone) shows everything at once too: one card of dark glass at the bottom of the first screen, which turns to the
// next world every 6 seconds (the same rule as in hero.css)
const CAROUSEL = "(max-aspect-ratio: 1/1)";
function earthMaterial(sun) {
  const load = new THREE.TextureLoader();
  const tex = (f, srgb = true) => {
    const t = load.load(f);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = THREE.RepeatWrapping;
    return t;
  };
  return new THREE.ShaderMaterial({
    uniforms: {
      uDay: { value: tex(SHARP ? "textures/earth_day_4k.jpg" : "textures/earth_day.jpg") },
      uNight: { value: tex(SHARP ? "textures/earth_lights_4k.jpg" : "textures/earth_lights.jpg") },
      uClouds: { value: tex("textures/earth_clouds.jpg", false) },
      uSun: { value: sun },
      uDrift: { value: 0 },
    },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uDay; uniform sampler2D uNight; uniform sampler2D uClouds; uniform vec3 uSun; uniform float uDrift;
      varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vP);
        float d = dot(n, uSun);
        float lit = smoothstep(-0.08, 0.25, d);
        vec3 day = texture2D(uDay, vUv).rgb;
        vec3 night = texture2D(uNight, vUv).rgb;
        float cloud = texture2D(uClouds, vUv + vec2(uDrift, 0.0)).r;
        // the sea shines where the Sun is mirrored in it (the sea is darker and bluer than the land)
        float sea = smoothstep(0.05, 0.0, day.r - day.b * 0.85);
        vec3 h = normalize(uSun + v);
        float glint = pow(max(dot(n, h), 0.0), 90.0) * sea * lit * 1.6;
        vec3 col = day * (0.04 + 1.15 * max(d, 0.0)) + vec3(1.0, 0.92, 0.8) * glint;
        // a warm band along the line of dusk
        col *= mix(vec3(1.0), vec3(1.25, 0.82, 0.62), smoothstep(0.3, 0.0, d) * lit);
        // the clouds, white in the Sun, dark at night, and a faint shadow of them on the ground
        col = mix(col, vec3(1.0) * (0.03 + 1.1 * max(d, 0.0)), cloud * 0.92);
        // the lights of the cities, only on the night side and not under the clouds
        col += vec3(1.0, 0.78, 0.45) * pow(night.r, 1.4) * 1.6 * (1.0 - lit) * (1.0 - cloud * 0.8);
        // the air seen edge on: a blue haze at the rim, on the side towards the Sun
        float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        col += vec3(0.32, 0.58, 1.0) * rim * smoothstep(-0.25, 0.5, d) * 1.1;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
// the glow of the air around the Earth: a slightly larger sphere seen from inside, bright just outside the edge, on the side of the Sun
function airMaterial(sun) {
  return new THREE.ShaderMaterial({
    uniforms: { uSun: { value: sun } },
    vertexShader: `varying vec3 vN; varying vec3 vP;
      void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uSun; varying vec3 vN; varying vec3 vP;
      void main(){
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vP);
        float f = -dot(n, v); // 0 at the outer edge, larger inwards
        float glow = pow(clamp(f / 0.36, 0.0, 1.0), 3.0);
        float sunSide = smoothstep(-0.35, 0.55, dot(n, uSun));
        vec3 c = mix(vec3(1.0, 0.55, 0.3), vec3(0.35, 0.62, 1.0), smoothstep(-0.1, 0.4, dot(n, uSun)));
        gl_FragColor = vec4(c * glow * sunSide * 1.4, 1.0);
      }`,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}
function glowTexture(inner, outer) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, inner);
  r.addColorStop(0.18, outer);
  r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function stars() {
  const N = 2600;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  let s = 3;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) {
    const z = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    pos.set([Math.cos(a) * r * 300, z * 300, Math.sin(a) * r * 300], i * 3);
    const b = 0.25 + rnd() ** 3 * 0.9;
    const warm = rnd();
    col.set([b * (0.85 + warm * 0.15), b * 0.92, b * (1.05 - warm * 0.2)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, depthWrite: false }));
}

function scene3d(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch {
    return null; // no WebGL: the page behind the text is the dark sky of the style sheet
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#02040a");
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 1000);
  camera.position.set(0, 0, 3.4);
  const sun = new THREE.Vector3(-0.32, 0.8, -0.5).normalize(); // just behind the upper edge of the Earth: the Sun rises over its horizon
  const earth = new THREE.Group();
  earth.rotation.z = 0.41; // the tilt of the axis, 23.4 degrees
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), earthMaterial(sun));
  globe.rotation.y = -2.1; // Europe and Africa towards the light
  const air = new THREE.Mesh(new THREE.SphereGeometry(1.045, 96, 64), airMaterial(sun));
  earth.add(globe, air);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,250,235,1)", "rgba(255,205,150,0.22)"), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,230,200,0.28)", "rgba(120,160,255,0.08)"), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  scene.add(stars(), earth, sunHalo, sunGlow);
  // where the Earth stands: to the right on a wide screen (the text on the left), low and large on a tall one (the text above)
  const layout = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const tall = h > w;
    const row = matchMedia(ONE_SCREEN).matches; // the cards cover the bottom: the Earth a little higher
    earth.position.set(tall ? 0.2 : 1.25, tall ? -1.28 : row ? -0.85 : -1.05, 0);
    earth.scale.setScalar(tall ? 1.15 : 1.45);
    // the Sun just behind the edge of the Earth, as seen from the camera: on the outline, in the direction of the light
    const out = new THREE.Vector3(sun.x, sun.y, 0).normalize();
    const limb = earth.position.clone().addScaledVector(out, earth.scale.x * 1.01);
    limb.z = 0.4;
    sunGlow.position.copy(limb);
    sunHalo.position.copy(limb);
    sunGlow.scale.setScalar(0.32);
    sunHalo.scale.setScalar(1.8);
  };
  layout();
  window.addEventListener("resize", layout);
  let raf = 0;
  let active = true; // false while the Earth is scrolled out of view: then nothing is drawn
  const t0 = performance.now();
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (!active) return;
    const t = (performance.now() - t0) / 1000;
    if (!REDUCED) {
      globe.rotation.y = -2.1 + t * 0.012; // much faster than the real Earth, but still calm
      camera.position.x = Math.sin(t * 0.05) * 0.06;
      camera.position.y = Math.sin(t * 0.037) * 0.04;
      camera.lookAt(0, 0, 0);
    }
    renderer.render(scene, camera);
  };
  frame();
  return {
    setActive(on) {
      active = on;
    },
    stop() {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", layout);
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const v of Object.values(o.material?.uniforms ?? {})) v.value?.isTexture && v.value.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
    },
  };
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// window.__hero: { open, closed } — closed is a promise of what the visitor chose: "explore" (the first flight) or "tab:<area>" (the panel
// of the universe, open at that area)
const WORLDS = [
  { id: "explore", img: "textures/home/discover.webp" },
  { id: "learn", img: "textures/home/learn.webp" },
  { id: "sims", img: "textures/home/sims.webp" },
  { id: "self", img: "textures/home/self.webp" },
];
// The Big Bang film (bigbangfilm.js) plays once, before the Earth, at the first visit: a visitor who asked for less motion does not get it, ?film=0
// turns it off, ?film=1 shows it again. A button on the first screen shows it again later.
function filmWanted() {
  const q = new URLSearchParams(location.search).get("film");
  if (q === "0") return false;
  if (q === "1") return true;
  return newcomer && !REDUCED; // only at the first visit; the skip button is always there
}
// Who comes for the first time is led into the story (Entwurf B, draftb.js, German and English only); who has been here gets all the ways
// side by side. ?neu shows the page as a newcomer sees it, ?entwurf=a or b picks one of the two.
const newcomer = (() => {
  if (new URLSearchParams(location.search).has("neu")) return true;
  try {
    return !localStorage.getItem("home-seen") && !localStorage.getItem("bbfilm");
  } catch {
    return false;
  }
})();
const storyLang = () => ["de", "en"].includes(pageLang());
function storyWanted() {
  const e = new URLSearchParams(location.search).get("entwurf");
  return e === "b" || (e !== "a" && newcomer && storyLang());
}
// the way to the story for who has been here: it names the chapter where they stopped
const STORY = {
  de: { all: "Die Reise: Urknall bis Zukunft", on: "Reise fortsetzen: ", names: { stars: "die Sterne", galaxies: "die Galaxien", sun: "die Sonne", earth: "die Erde", future: "die Zukunft" } },
  en: { all: "The journey: Big Bang to future", on: "Continue the journey: ", names: { stars: "the stars", galaxies: "the galaxies", sun: "the Sun", earth: "the Earth", future: "the future" } },
};
function storyLink() {
  const tx = STORY[pageLang()];
  let seen = [];
  try {
    seen = JSON.parse(localStorage.getItem("journey-b") ?? "[]");
  } catch {}
  const chapters = Object.keys(tx.names);
  const next = chapters.find((id) => !seen.includes(id));
  const b = el("button", "hero-story", `${next && chapters.some((id) => seen.includes(id)) ? tx.on + tx.names[next] : tx.all} →`);
  b.type = "button";
  b.addEventListener("click", () => {
    const q = new URLSearchParams(location.search);
    const keep = new URLSearchParams({ entwurf: "b", film: "0" });
    for (const k of ["lang", "dev"]) if (q.has(k)) keep.set(k, q.get(k));
    location.assign(`${location.pathname}?${keep}`);
  });
  return b;
}
function showHero() {
  if (!wanted()) return;
  if (!filmWanted()) return buildHero();
  // until the film is over the first flight of the map waits, as it waits for the first screen
  let release;
  window.__hero = { open: true, closed: new Promise((r) => (release = r)) };
  const clearRun = () => {
    try {
      localStorage.removeItem("bbfilm-run");
    } catch {}
  };
  const afterFilm = () => {
    clearRun();
    try {
      localStorage.setItem("bbfilm", "seen");
    } catch {}
    buildHero();
    window.__hero.closed.then(release);
  };
  // a phone starts it only when the map has finished loading its pictures (the two together were more than an iPhone held: the page was closed by
  // the system at the first frame of the film, with 137 MB of script memory in use)
  // a safety valve: if the page was closed by the system while the film ran (the marker is still there at the next visit), the film is skipped
  // once and the first screen opens at once
  let crashed = false;
  try {
    crashed = !!localStorage.getItem("bbfilm-run");
  } catch {}
  if (crashed) {
    clearRun();
    buildHero();
    window.__hero.closed.then(release);
    return;
  }
  const start = () => (
    (() => {
      try {
        localStorage.setItem("bbfilm-run", String(Date.now()));
      } catch {}
      addEventListener("pagehide", clearRun, { once: true }); // leaving by hand is no crash
    })(),
    import("./bigbangfilm.js").then((m) => m.playBigBang({ lang: pageLang(), onEnd: afterFilm })).catch(afterFilm)
  );
  if (Math.min(innerWidth, innerHeight) < 700) {
    const later = () => setTimeout(start, 2500);
    if (document.readyState === "complete") later();
    else addEventListener("load", later, { once: true });
  } else start();
}
function buildHero() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "hero.css";
  document.head.append(link);
  const tx = TEXT[pageLang()];
  const root = el("div", "hero");
  root.id = "hero";
  // the first screen: the Earth, the sentence, the two buttons
  const screen = el("section", "hero-screen");
  screen.setAttribute("aria-labelledby", "hero-title");
  const canvas = el("canvas", "hero-canvas");
  canvas.setAttribute("aria-hidden", "true");
  const shade = el("div", "hero-shade");
  const brand = el("div", "hero-brand", "Space Explorer");
  const box = el("div", "hero-text");
  const h = el("h1", "hero-title", tx.title);
  h.id = "hero-title";
  const p = el("p", "hero-sub", tx.sub);
  const actions = el("div", "hero-actions");
  const go = el("button", "hero-go", tx.explore);
  go.type = "button";
  // a second, quieter way in: straight to the learning area of the panel
  const learn = el("button", "hero-learn", tx.learn);
  learn.type = "button";
  learn.addEventListener("click", () => close("tab:learn"));
  actions.append(go, learn);
  if (storyLang() && !storyWanted()) actions.append(storyLink());
  box.append(h, p, actions);
  const more = el("button", "hero-more");
  more.type = "button";
  more.setAttribute("aria-label", tx.more);
  more.innerHTML = '<span class="hero-more-label"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  more.querySelector(".hero-more-label").textContent = tx.moreLabel;
  const tune = el("button", "hero-music");
  tune.type = "button";
  const replay = el("button", "hero-credits-open hero-replay", tx.film);
  replay.type = "button";
  screen.append(canvas, shade, brand, tune, box, more);
  // the four worlds under it
  const worlds = el("section", "hero-worlds");
  worlds.setAttribute("aria-labelledby", "hero-worlds-title");
  const wt = el("h2", "hero-worlds-title", tx.worldsTitle);
  wt.id = "hero-worlds-title";
  const grid = el("div", "hero-grid");
  const choose = [];
  for (const w of WORLDS) {
    const [title, text, action, note] = tx.worlds[w.id];
    const card = el("article", "world");
    const img = el("img", "world-img");
    img.src = w.img;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    const body = el("div", "world-body");
    const b = el("button", "world-go", action);
    b.type = "button";
    b.addEventListener("click", () => close(`tab:${w.id}`));
    choose.push(b);
    body.append(el("h3", "world-title", title), el("p", "world-text", text));
    if (note) body.append(el("p", "world-note", note));
    body.append(b);
    card.append(img, body);
    card.addEventListener("click", (e) => e.target !== b && b.click());
    grid.append(card);
  }
  // the dots of the card on a phone: one per world, a tap shows that world
  const dots = el("div", "hero-dots");
  WORLDS.forEach((w, i) => {
    const d = el("button", "hero-dot");
    d.type = "button";
    d.setAttribute("aria-label", tx.worlds[w.id][0]);
    d.addEventListener("click", () => {
      auto = false;
      show(i);
    });
    dots.append(d);
  });
  // the image credits: one small link, which opens all of them (CC BY 4.0 allows the credit through a link to a place that gives it)
  const creditsOpen = el("button", "hero-credits-open", tx.credits[0]);
  creditsOpen.type = "button";
  const credits = document.createElement("dialog");
  credits.className = "hero-credits";
  credits.setAttribute("aria-label", tx.credits[0]);
  const creditsClose = el("button", "hero-credits-close", "×");
  creditsClose.type = "button";
  creditsClose.setAttribute("aria-label", tx.credits[1]);
  const ext = (href, text) => {
    const a = el("a", "", text);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    return a;
  };
  const sources = el("p", "hero-credits-links");
  sources.append(
    ext("https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/", "Blue Marble"), " · ",
    ext("https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps", "Black Marble"), " · ",
    ext("https://www.eso.org/public/images/eso0932a/", "ESO eso0932a"), " · ",
    ext("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0"),
  );
  credits.append(creditsClose, el("h2", "", tx.credits[0]), el("p", "", tx.credit), el("p", "", tx.pictures), sources);
  creditsOpen.addEventListener("click", () => credits.showModal());
  creditsClose.addEventListener("click", () => credits.close());
  credits.addEventListener("click", (e) => e.target === credits && credits.close()); // a click beside the box closes it
  worlds.append(wt, el("p", "hero-worlds-sub", tx.worldsSub), grid, dots, replay, creditsOpen);
  // on a phone: the card turns to the next world every 6 seconds, in a loop. It stops for good as soon as the visitor touches it (or
  // swipes, or uses the dots), and it never moves by itself when the device asks for reduced motion.
  let at = 0;
  let auto = !REDUCED;
  const step = () => (grid.children[1] ? grid.children[1].offsetLeft - grid.children[0].offsetLeft : 1) || 1;
  const mark = () => [...dots.children].forEach((d, i) => d.setAttribute("aria-current", String(i === at)));
  const show = (i) => {
    at = i;
    grid.scrollTo({ left: i * step(), behavior: REDUCED ? "auto" : "smooth" });
    mark();
  };
  grid.addEventListener("scroll", () => {
    const i = Math.round(grid.scrollLeft / step());
    if (i !== at && i >= 0 && i < WORLDS.length) {
      at = i;
      mark();
    }
  }, { passive: true });
  for (const ev of ["pointerdown", "touchstart", "wheel", "focusin"]) grid.addEventListener(ev, () => (auto = false), { passive: true });
  mark();
  const turn = setInterval(() => {
    if (!root.isConnected) return clearInterval(turn);
    if (auto && !document.hidden && !credits.open && matchMedia(CAROUSEL).matches) show((at + 1) % WORLDS.length);
  }, 6000);
  root.append(screen, worlds, credits);
  document.body.append(root);
  let gl = null;
  // the canvas gets its size from the style sheet, so the scene starts when that is there
  const begin = () => {
    gl = scene3d(canvas);
    // the Earth is drawn only while it is in view
    if (gl && "IntersectionObserver" in window) new IntersectionObserver(([e]) => gl.setActive(e.isIntersecting)).observe(screen);
  };
  if (link.sheet) begin();
  else {
    link.addEventListener("load", begin, { once: true });
    link.addEventListener("error", begin, { once: true });
  }
  more.addEventListener("click", () => worlds.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }));
  // the music: off until the visitor switches it on (and on again at the next visit, with the first click, if it was left on)
  const music = createMusic();
  let musicWanted = false;
  try {
    musicWanted = localStorage.getItem("music") === "on";
  } catch {}
  const showTune = () => {
    tune.textContent = "";
    const icon = el("span", "hero-music-icon", music.playing ? "❚❚" : "♪");
    icon.setAttribute("aria-hidden", "true");
    tune.append(icon, el("span", "", music.playing ? tx.music[1] : tx.music[0]));
    tune.setAttribute("aria-pressed", String(music.playing));
  };
  const remember = (on) => {
    try {
      localStorage.setItem("music", on ? "on" : "off");
    } catch {}
  };
  tune.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (music.playing) music.stop();
    else await music.start();
    remember(music.playing);
    showTune();
  });
  // the film again: the hero music rests while it plays
  replay.addEventListener("click", (e) => {
    e.stopPropagation();
    if (music.playing) {
      music.stop();
      showTune();
    }
    import("./bigbangfilm.js").then((m) => m.playBigBang({ lang: pageLang() }));
  });
  showTune();
  if (musicWanted) {
    const first = async (e) => {
      if (e.target === tune || !state.open) return;
      await music.start();
      showTune();
    };
    root.addEventListener("pointerdown", first, { once: true });
  }
  let resolve;
  const state = { open: true, closed: new Promise((r) => (resolve = r)) };
  window.__hero = state;
  const close = (choice) => {
    if (!state.open) return;
    state.open = false;
    document.removeEventListener("keydown", onKey);
    resolve(choice);
    music.stop(4); // the music fades out while the map opens
    root.classList.add("hero-leaving");
    setTimeout(() => {
      gl?.stop();
      root.remove();
    }, REDUCED ? 0 : 900);
  };
  const onKey = (e) => e.key === "Escape" && !credits.open && close("explore"); // Escape in the credits closes only them
  document.addEventListener("keydown", onKey);
  go.addEventListener("click", () => close("explore"));
  // Entwurf B of this screen (draftb.js): the story, for who comes for the first time
  try {
    localStorage.setItem("home-seen", "1");
  } catch {}
  if (storyWanted()) {
    import("./draftb.js").then((m) => m.applyDraftB({ root, lang: pageLang(), parts: { screen, title: h, replay, tune, credits: creditsOpen }, close }));
  }
  requestAnimationFrame(() => go.focus({ preventScroll: true }));
}

showHero();
