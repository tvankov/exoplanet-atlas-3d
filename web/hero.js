// The first screen: the Earth from space, large, with its thin blue air lit by the Sun at the horizon, the stars behind, one sentence and two
// buttons. It stands in front of the map until the visitor chooses; the first flight of the map waits for it (main.js reads window.__hero).
// It is its own module with its own style sheet (hero.css), loaded before main.js in index.html, so that it shows at once and so that the page
// goes back to how it was by removing that one line (the state before it is the git tag "vor-hero").
// The picture of the Earth: NASA Blue Marble (textures/earth_day.jpg, earth_lights.jpg, earth_clouds.jpg, see the README). The light is drawn
// as it falls: day where the Sun shines, the lights of the cities on the night side, the air glowing at the edge.
import * as THREE from "three";

const TEXT = {
  en: {
    title: "The universe is waiting to be discovered.",
    sub: "Discover alien worlds. Understand the secrets of the cosmos. Build, experiment and explore the universe yourself.",
    explore: "Explore the universe",
    learn: "Start my learning journey",
    credit: "The Earth: NASA Blue Marble",
  },
  de: {
    title: "Das Universum wartet darauf, entdeckt zu werden.",
    sub: "Entdecke fremde Welten. Verstehe die Geheimnisse des Kosmos. Baue, experimentiere und erforsche das Universum selbst.",
    explore: "Universum erkunden",
    learn: "Meine Lernreise starten",
    credit: "Die Erde: NASA Blue Marble",
  },
  ja: {
    title: "宇宙は、発見されるのを待っている。",
    sub: "未知の世界を見つけよう。宇宙の謎を理解しよう。自分で作り、実験し、宇宙を探検しよう。",
    explore: "宇宙を探検する",
    learn: "学びの旅を始める",
    credit: "地球：NASA Blue Marble",
  },
  bg: {
    title: "Вселената чака да бъде открита.",
    sub: "Открий непознати светове. Разбери тайните на космоса. Строй, експериментирай и изследвай Вселената сам.",
    explore: "Изследвай Вселената",
    learn: "Започни учебното си пътешествие",
    credit: "Земята: NASA Blue Marble",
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
  return [...q.keys()].every((k) => ["v", "dev", "lang", "hero"].includes(k));
}

const REDUCED = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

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
      uDay: { value: tex("textures/earth_day.jpg") },
      uNight: { value: tex("textures/earth_lights.jpg") },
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
    earth.position.set(tall ? 0.2 : 1.25, tall ? -1.55 : -1.15, 0);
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
  const t0 = performance.now();
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const t = (performance.now() - t0) / 1000;
    if (!REDUCED) {
      globe.rotation.y = -2.1 + t * 0.012; // much faster than the real Earth, but still calm
      globe.material.uniforms.uDrift.value = t * 0.0012;
      camera.position.x = Math.sin(t * 0.05) * 0.06;
      camera.position.y = Math.sin(t * 0.037) * 0.04;
      camera.lookAt(0, 0, 0);
    }
    renderer.render(scene, camera);
  };
  frame();
  return {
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

// window.__hero: { open, closed } — closed is a promise of what the visitor chose ("explore" or "learn")
function showHero() {
  if (!wanted()) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "hero.css";
  document.head.append(link);
  const tx = TEXT[pageLang()];
  const root = el("section", "hero");
  root.id = "hero";
  root.setAttribute("aria-labelledby", "hero-title");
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
  const learn = el("button", "hero-learn", tx.learn);
  learn.type = "button";
  actions.append(go, learn);
  box.append(h, p, actions);
  const credit = el("small", "hero-credit", tx.credit);
  root.append(canvas, shade, brand, box, credit);
  document.body.append(root);
  let gl = null;
  // the canvas gets its size from the style sheet, so the scene starts when that is there
  const begin = () => (gl = scene3d(canvas));
  if (link.sheet) begin();
  else {
    link.addEventListener("load", begin, { once: true });
    link.addEventListener("error", begin, { once: true });
  }
  let resolve;
  const state = { open: true, closed: new Promise((r) => (resolve = r)) };
  window.__hero = state;
  const close = (choice) => {
    if (!state.open) return;
    state.open = false;
    document.removeEventListener("keydown", onKey);
    resolve(choice);
    root.classList.add("hero-leaving");
    setTimeout(() => {
      gl?.stop();
      root.remove();
    }, REDUCED ? 0 : 900);
  };
  const onKey = (e) => e.key === "Escape" && close("explore");
  document.addEventListener("keydown", onKey);
  go.addEventListener("click", () => close("explore"));
  learn.addEventListener("click", () => close("learn"));
  requestAnimationFrame(() => go.focus({ preventScroll: true }));
}

showHero();
