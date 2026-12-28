// The 3D pictures of ten discoveries (kilonova, a star torn apart, WASP-12 b, HD 189733 b, Saturn's hexagon, supernova 1987A, Eta Carinae,
// the Bullet Cluster, the Fermi bubbles, a magnetar). All are artist's pictures drawn by shaders and particles: colours are chosen to be
// readable, sizes and times are not to scale. Each picture is built round a sphere of about radius 1 that faces the camera (+z), and has a
// second view (userData.stage) for the later pages of its story. main.js puts them into EXHIBITS.

const LANGS = ["en", "de", "ja", "bg"];

export function makeScenes({ THREE, NOISE_GLSL, renderer, skyPoint, skyEye, saturnPlace, starSurface, mulberry, isMobile, degree, getLang, lightYears, rainSound }) {
  const DEG = degree;
  const HALF = isMobile ? 0.5 : 1;
  const pick = (words) => words[Math.max(0, LANGS.indexOf(getLang()))] ?? words[0];
  const size = new THREE.Vector2();
  const smooth = THREE.MathUtils.smoothstep;
  const clamp = THREE.MathUtils.clamp;

  // ---------------------------------------------------------------- the parts the pictures are made of

  const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

  // a soft light that always faces the camera: a bright core, a wide halo and (rays > 0) the cross of a bright star
  function glow(color, width, { power = 1, rays = 0 } = {}) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        ...ADD,
        uniforms: { uColor: { value: new THREE.Color(color) }, uPower: { value: power }, uRays: { value: rays }, uWidth: { value: width } },
        vertexShader: `uniform float uWidth; varying vec2 vAt; void main() { vAt = position.xy * 2.0; float s = length(modelMatrix[0].xyz);
          vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy * uWidth * s; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 uColor; uniform float uPower, uRays; varying vec2 vAt;
          void main() {
            float r = length(vAt);
            if (r > 1.0) discard;
            float core = exp(-r * r * 60.0), halo = exp(-r * 4.5) * 0.5;
            float cross = (exp(-abs(vAt.x) * 70.0) * exp(-abs(vAt.y) * 3.0) + exp(-abs(vAt.y) * 70.0) * exp(-abs(vAt.x) * 3.0)) * uRays;
            vec3 col = uColor * (halo + cross) + mix(uColor, vec3(1.0), 0.7) * core;
            gl_FragColor = vec4(col * uPower * (1.0 - smoothstep(0.6, 1.0, r)), 1.0);
          }`,
      })
    );
    mesh.frustumCulled = false;
    return mesh;
  }

  // a cloud of glowing points. make(i, random) gives { p, c, s, a } (place, colour, size in units of the picture, four numbers of its own);
  // move is GLSL that may change p (vec3), col (vec3), sz and alpha (float) from uTime, uA, uB, uC and the own numbers a (vec4)
  function points(count, seed, make, move = "", uniforms = {}) {
    const random = mulberry(seed);
    const at = new Float32Array(count * 3), tone = new Float32Array(count * 3), scale = new Float32Array(count), own = new Float32Array(count * 4);
    const colour = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const one = make(i, random);
      at.set(one.p, i * 3);
      colour.set(one.c);
      tone.set([colour.r, colour.g, colour.b], i * 3);
      scale[i] = one.s;
      own.set(one.a ?? [random(), random(), random(), random()], i * 4);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
    geometry.setAttribute("tone", new THREE.BufferAttribute(tone, 3));
    geometry.setAttribute("scale", new THREE.BufferAttribute(scale, 1));
    geometry.setAttribute("own", new THREE.BufferAttribute(own, 4));
    const cloud = new THREE.Points(
      geometry,
      new THREE.ShaderMaterial({
        ...ADD,
        uniforms: { uTime: { value: 0 }, uA: { value: 0 }, uB: { value: 0 }, uC: { value: 0 }, uHigh: { value: 1000 }, ...uniforms },
        vertexShader: `uniform float uTime, uA, uB, uC, uHigh; attribute vec3 tone; attribute float scale; attribute vec4 own;
          varying vec3 vCol; varying float vAlpha;
          void main() {
            vec3 p = position, col = tone; float sz = scale, alpha = 1.0; vec4 a = own;
            ${move}
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            float px = sz * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * uHigh * 0.5 / max(-mv.z, 1e-6);
            vAlpha = alpha * min(1.0, px); // a point under a pixel fades instead of flickering
            gl_PointSize = clamp(px, 1.0, 90.0);
            vCol = col;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `varying vec3 vCol; varying float vAlpha;
          void main() {
            float r = length(gl_PointCoord - 0.5) * 2.0;
            if (r > 1.0 || vAlpha <= 0.001) discard;
            gl_FragColor = vec4(vCol * (exp(-r * r * 3.5) - 0.03) * vAlpha, 1.0);
          }`,
      })
    );
    cloud.frustumCulled = false;
    return cloud;
  }

  // a surface with a shader of its own: body is the GLSL of main(), which sets gl_FragColor from vP (place), vN (normal), vV (to the eye)
  function surface(geometry, body, uniforms = {}, options = {}, vertex = "") {
    return new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uA: { value: 0 }, uB: { value: 0 }, ...uniforms },
        vertexShader: `uniform float uTime, uA, uB; varying vec3 vP, vN, vV; varying vec2 vUv; ${vertex ? NOISE_GLSL : ""}
          void main() {
            vec3 p = position, n = normal; vUv = uv;
            ${vertex}
            vP = p; vN = normalize(normalMatrix * n);
            vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `uniform float uTime, uA, uB; ${Object.keys(uniforms).map((k) => `uniform ${uniforms[k].value?.isColor || uniforms[k].value?.isVector3 ? "vec3" : "float"} ${k};`).join(" ")}
          varying vec3 vP, vN, vV; varying vec2 vUv; ${NOISE_GLSL}
          void main() { ${body} }`,
        ...options,
      })
    );
  }
  const ball = (radius) => new THREE.SphereGeometry(radius, isMobile ? 96 : 160, isMobile ? 64 : 112);
  const SHELL = { ...ADD, side: THREE.DoubleSide };

  // a shining rim round a ball (air, or the edge of a shock): brightest where one looks along it
  const rim = (radius, color, strength = 1) =>
    surface(ball(radius), "float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0); gl_FragColor = vec4(uColor * pow(1.0 - mu, 2.0) * smoothstep(0.0, 0.35, mu) * uStrength * 2.4, 1.0);", { uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } }, ADD);

  // a flat disc of glowing gas round a centre: spiral streaks that turn faster inside, one side brighter (it comes towards us)
  function disc(inner, outer, hot, cool) {
    return surface(
      new THREE.RingGeometry(inner, outer, 160, 24),
      `float r = length(vP.xy), x = (r - uInner) / (uOuter - uInner), ang = atan(vP.y, vP.x);
       float turn = ang + uTime * 1.6 / (0.25 + r * r * 4.0) - r * 7.0;
       float n = fbm(vec3(cos(turn) * 2.2, sin(turn) * 2.2, r * 9.0));
       float fine = noise(vec3(cos(turn) * 9.0, sin(turn) * 9.0, r * 40.0));
       float light = smoothstep(0.0, 0.06, x) * pow(1.0 - clamp(x, 0.0, 1.0), 1.5) * (0.25 + 1.5 * n * n + fine * 0.5);
       vec3 col = mix(uHot, uCool, smoothstep(0.0, 0.6, x));
       gl_FragColor = vec4(col * light * (1.0 + 0.6 * cos(ang)) * 1.7 * uShow, 1.0);`,
      { uInner: { value: inner }, uOuter: { value: outer }, uHot: { value: new THREE.Color(hot) }, uCool: { value: new THREE.Color(cool) }, uShow: { value: 1 } },
      SHELL
    );
  }

  const set = (object, name, value) => {
    const u = object.material.uniforms[name];
    if (u) u.value = value;
  };
  // the clock of every shader of a picture, and the height of the picture in pixels (for the sizes of the points)
  function clock(group, now) {
    renderer.getDrawingBufferSize(size);
    group.traverse((o) => {
      const u = o.material?.uniforms;
      if (!u) return;
      if (u.uTime) u.uTime.value = now;
      if (u.uHigh) u.uHigh.value = size.y;
    });
  }

  // a scene: group at the place, scaled so that radius 1 takes the given angle; make(root) fills it and returns step(mode, t, now)
  function scene({ name, note, noteKey, label, legend, captions, place, angle, tilt = [0, 0, 0], second, jumps, make }) {
    return {
      note: noteKey,
      noteWords: note,
      pixelRatio: isMobile ? 1.5 : 1.25,
      hideSolar: true,
      label: () => `${pick(label.name)} · ${label.ly ? `${label.ly >= 1e6 ? new Intl.NumberFormat(getLang(), { notation: "compact", maximumSignificantDigits: 3 }).format(label.ly) : label.ly.toLocaleString(getLang())} ${lightYears()}` : pick(label.where)}`,
      place,
      build(point, eye) {
        const group = new THREE.Group(), root = new THREE.Group();
        group.position.copy(point);
        group.scale.setScalar(point.distanceTo(eye) * Math.tan(angle[isMobile ? 0 : 1] * DEG));
        group.lookAt(eye);
        root.rotation.set(...tilt);
        group.add(root);
        const run = make(root);
        let mode = 0, want = 0, last = null, shown = null, jump = null, from = null;
        group.userData.stage = (view) => {
          want = view === second ? 1 : 0;
          if (view === shown) return;
          shown = view;
          jump = jumps?.[view] ?? null;
          from = null;
        };
        group.userData.run = (t, now) => {
          const dt = last === null ? 0 : clamp(now - last, 0, 0.1);
          last = now;
          mode += clamp(want - mode, -dt / 1.6, dt / 1.6);
          clock(group, now);
          if (jump && now) from ??= t;
          const said = run(smooth(mode, 0, 1), jump && from !== null ? Math.min(jump[1], jump[0] + t - from) : t, now);
          if (captions && now) say(pick(captions[said]));
        };
        if (legend) group.userData.legend = legend.map(([color, ...words]) => [color, pick(words)]);
        group.userData.run(0, 0);
        return group;
      },
      step: (model, t, now) => model.userData.run(t, now),
    };
  }
  function say(words) {
    let line = document.getElementById("exhibit-caption");
    if (!line) {
      line = Object.assign(document.createElement("p"), { id: "exhibit-caption" });
      line.setAttribute("aria-live", "polite");
      document.body.append(line);
    }
    if (line.textContent !== words) {
      line.textContent = words;
      line.getAnimations().forEach((x) => x.cancel());
      line.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: "ease-out" });
    }
  }
  // a name written into the picture: words on a dark pill that always faces the camera. high = its height in units of the picture
  function tag(words, color = "#ffffff", high = 0.09) {
    const text = pick(words), canvas = document.createElement("canvas"), font = "600 56px system-ui, sans-serif";
    let g = canvas.getContext("2d");
    g.font = font;
    canvas.width = Math.ceil(g.measureText(text).width) + 56;
    canvas.height = 92;
    g = canvas.getContext("2d");
    g.fillStyle = "rgba(4,8,20,0.62)";
    g.beginPath();
    g.roundRect(0, 0, canvas.width, canvas.height, 40);
    g.fill();
    g.font = font;
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, canvas.width / 2, 49);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    const tall = high * (isMobile ? 1.12 : 1);
    sprite.scale.set((tall * canvas.width) / canvas.height, tall, 1);
    sprite.renderOrder = 20;
    return sprite;
  }
  const fade = (sprite, value) => {
    sprite.material.opacity = value;
    sprite.visible = value > 0.02;
  };
  // which of the steps a time falls in: ends[i] is the second at which step i is over
  const stepAt = (time, ends) => ends.findIndex((end) => time < end);
  const far = (ra, dec, ly) => () => {
    const point = skyPoint({ ra, dec, ly });
    return { point, eye: skyEye(point) };
  };

  // ---------------------------------------------------------------- a star as one sees it through a filter: boiling granules, spots with their
  // rims, bright faculae near the edge, the thin red chromosphere, the corona and loops of gas standing on it. Radius 1; takes the same colours
  // as starSurface of main.js, so it can stand in its place.
  const SUN_VERTEX = `varying vec3 vP, vN, vV; void main() { vP = position; vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
  const SUN_FRAGMENT = `
    uniform float uTime, uCells, uSpots; uniform vec3 uHot, uMid, uCool; varying vec3 vP, vN, vV; ${NOISE_GLSL}
    vec3 seedOf(vec3 c) { return fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }
    // the granules: the distance to the two nearest of points that wander (a narrow dark lane where both are equally near)
    vec2 cells(vec3 p, float t) {
      vec3 i = floor(p), f = fract(p); vec2 d = vec2(8.0);
      for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec3 g = vec3(float(x), float(y), float(z)); vec3 h = seedOf(i + g);
        vec3 r = g + 0.5 + 0.4 * sin(t + 6.2832 * h) - f; float q = dot(r, r);
        if (q < d.x) { d.y = d.x; d.x = q; } else if (q < d.y) d.y = q;
      }
      return sqrt(d);
    }
    void main() {
      vec3 n = normalize(vP);
      float mu = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
      vec3 warp = vec3(noise(n * 9.0 + uTime * 0.05), noise(n * 9.0 + 7.3), noise(n * 9.0 + 3.1)) - 0.5;
      vec2 c = cells(n * uCells * 4.5 + warp * 1.4, uTime * 0.9);
      float lane = smoothstep(0.02, 0.3, c.y - c.x);
      float grain = mix(0.45, 0.95, lane) * (1.0 - 0.35 * c.x);
      float big = fbm(n * uCells * 0.9 + warp + uTime * 0.02);
      float fine = noise(n * uCells * 22.0 + uTime * 0.3);
      float heat = clamp(0.1 + grain * 0.62 + (big - 0.5) * 0.9 + (fine - 0.5) * 0.22, 0.0, 1.0);
      vec3 col = mix(uCool, uMid, smoothstep(0.1, 0.5, heat));
      col = mix(col, uHot, smoothstep(0.48, 0.9, heat));
      // spots: a dark core in a rim of threads that point to its middle
      float field = noise(n * 3.4 + 11.0) * 0.8 + noise(n * 9.0 + 4.0) * 0.2 + (noise(n * 40.0) - 0.5) * 0.04;
      float edge = 0.86 - 0.3 * uSpots;
      float on = step(0.005, uSpots);
      float rim = smoothstep(edge - 0.035, edge - 0.015, field) * on, core = smoothstep(edge + 0.012, edge + 0.03, field) * on;
      float thread = noise(n * 95.0 + warp * 20.0);
      col = mix(col, uCool * (0.45 + 0.9 * thread), rim * 0.9);
      col = mix(col, uCool * 0.08, core);
      float limb = pow(1.0 - mu, 1.5);
      float facula = smoothstep(0.62, 0.8, fbm(n * 11.0 + 2.0)) * (1.0 - lane * 0.5);
      col += uHot * facula * limb * 0.8;
      col *= vec3(0.42 + 0.66 * pow(mu, 0.45), 0.3 + 0.75 * pow(mu, 0.6), 0.2 + 0.82 * pow(mu, 0.8));
      col += vec3(1.0, 0.28, 0.08) * pow(1.0 - mu, 5.0) * (0.5 + noise(n * 60.0 + uTime * 0.5));
      gl_FragColor = vec4(col, 1.0);
    }`;
  // as a telescope sees it: a smooth ball, darker and redder towards the edge, sprinkled with very fine grain, with the brighter
  // network and few groups of dark spots in bright surroundings
  const SUN_PHOTO = `
    uniform float uTime, uCells, uSpots; uniform vec3 uHot, uMid, uCool; varying vec3 vP, vN, vV; ${NOISE_GLSL}
    void main() {
      vec3 n = normalize(vP);
      float mu = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
      vec3 warp = vec3(fbm(n * 6.0), fbm(n * 6.0 + 4.1), fbm(n * 6.0 + 8.3)) - 0.5;
      float grain = noise(n * 120.0 + warp * 9.0 + uTime * 0.35) * 0.6 + noise(n * 240.0 - uTime * 0.5) * 0.4;
      float super_ = fbm(n * 15.0 + warp * 3.0 + uTime * 0.015);
      float net = pow(clamp(1.0 - abs(noise(n * 26.0 + warp * 5.0) - 0.5) * 2.0, 0.0, 1.0), 8.0);
      float big = fbm(n * 2.6 + warp * 2.0);
      vec3 base = mix(uMid, uHot, pow(mu, 0.7));
      base = mix(uCool * 1.25, base, smoothstep(0.0, 0.62, mu));
      vec3 col = base * (0.9 + (grain - 0.5) * 0.3 + (super_ - 0.5) * 0.28 + (big - 0.5) * 0.2);
      col += uHot * net * (0.05 + 0.3 * (1.0 - mu));
      float plage = smoothstep(0.6, 0.76, fbm(n * 7.0 + warp * 3.0 + 2.0));
      col += uHot * plage * (0.08 + 0.45 * (1.0 - mu)) * (0.5 + grain);
      float field = fbm(n * 4.2 + warp * 1.5 + 11.0) + (noise(n * 45.0) - 0.5) * 0.05;
      float belt = 1.0 - smoothstep(0.25, 0.6, abs(n.y));
      float pen = smoothstep(0.69, 0.715, field) * belt, umbra = smoothstep(0.735, 0.75, field) * belt;
      col = mix(col, uCool * (0.35 + 0.8 * noise(n * 150.0 + warp * 40.0)), pen * 0.9);
      col = mix(col, uCool * 0.1, umbra);
      col += vec3(1.0, 0.3, 0.08) * pow(1.0 - mu, 4.0) * 0.7;
      gl_FragColor = vec4(col, 1.0);
    }`;
  const CORONA_FRAGMENT = `
    uniform float uTime; uniform vec3 uMid; varying vec3 vP, vN, vV; ${NOISE_GLSL}
    void main() {
      float mu = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
      float r = 1.9 * sqrt(max(1.0 - mu * mu, 0.0));
      if (r < 0.985) discard;
      vec3 d = normalize(vP);
      vec2 a = normalize(vN.xy + 1e-5);
      float ray = fbm(vec3(a * 5.0, r * 0.7 - uTime * 0.03));
      float hair = noise(vec3(a * 46.0, r * 5.0 - uTime * 0.35));
      float x = max(r - 1.0, 0.0);
      float glow = exp(-x * 9.0) * 0.75 + exp(-x * 3.2) * smoothstep(0.42, 0.75, ray) * 0.6;
      float spicule = (1.0 - smoothstep(0.0, 0.025 + 0.05 * hair * hair, x)) * hair;
      vec3 col = uMid * glow * (0.65 + 0.7 * hair) + vec3(1.0, 0.3, 0.1) * spicule * 1.2;
      gl_FragColor = vec4(col * (1.0 - smoothstep(1.55, 1.88, r)), 1.0);
    }`;
  function sunBall({ hot, mid, cool, cells = 4, spots = 0.1, loops = 7, seed = 17, photo = false }) {
    const uniforms = { uTime: { value: 0 }, uCells: { value: cells }, uSpots: { value: spots }, uHot: { value: new THREE.Color(hot) }, uMid: { value: new THREE.Color(mid) }, uCool: { value: new THREE.Color(cool) } };
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, isMobile ? 96 : 144, isMobile ? 64 : 96), new THREE.ShaderMaterial({ uniforms, vertexShader: SUN_VERTEX, fragmentShader: photo ? SUN_PHOTO : SUN_FRAGMENT }));
    const corona = new THREE.Mesh(new THREE.SphereGeometry(1.9, 64, 48), new THREE.ShaderMaterial({ ...ADD, side: THREE.BackSide, uniforms: { uTime: { value: 0 }, uMid: uniforms.uMid }, vertexShader: SUN_VERTEX, fragmentShader: CORONA_FRAGMENT }));
    body.add(corona);
    const random = mulberry(seed);
    for (let i = 0; i < loops; i++) {
      // the feet of a loop, near the edge of the disc as we see it, so that it stands against the dark
      const turn = random() * Math.PI * 2;
      const u = new THREE.Vector3(Math.cos(turn), Math.sin(turn), (random() - 0.45) * 0.9).normalize();
      const t = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).cross(u).normalize();
      const span = 0.18 + random() * 0.38, high = 0.07 + random() * random() * 0.34;
      for (let k = 0; k < 4; k++) {
        const jitter = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.035);
        const path = Array.from({ length: 24 }, (_, j) => {
          const s = j / 23, ang = span * (s - 0.5), up = Math.sin(Math.PI * s);
          return u.clone().multiplyScalar(Math.cos(ang)).addScaledVector(t, Math.sin(ang)).multiplyScalar(0.99 + high * up * (0.85 + 0.3 * k / 3)).addScaledVector(jitter, up);
        });
        body.add(surface(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 64, 0.004 + random() * 0.006, 6), "float n = fbm(vec3(vUv.x * 9.0 - uTime * uRun, vUv.y * 2.0, uRun * 7.0)); float ends = 0.35 + 0.65 * sin(vUv.x * 3.14159); gl_FragColor = vec4(mix(vec3(1.0, 0.18, 0.03), vec3(1.0, 0.7, 0.28), n * n) * pow(n, 2.0) * 3.2 * ends, 1.0);", { uRun: { value: 0.5 + random() * 0.9 } }, SHELL));
      }
    }
    return body;
  }

  // ---------------------------------------------------------------- 1. a kilonova: two neutron stars become one, and gold flies out

  const kilonova = scene({
    name: "kilonova", second: "kilonovagold", noteKey: "kilonovaNote",
    note: ["Artist's picture, slowed down and not to scale: red and gold stand for the heavy elements.", "Künstlerische Darstellung, nicht maßstäblich: Rot und Gold stehen für die schweren Elemente.", "想像図(縮尺は正しくありません)。赤と金は重い元素を表します。", "Художествено изображение, не в мащаб: червеното и златното са тежките елементи."],
    label: { name: ["Kilonova GW170817", "Kilonova GW170817", "キロノバ GW170817", "Килонова GW170817"], ly: 130000000 },
    legend: [["#7fb4ff", "fast, lighter matter", "schnelle, leichtere Materie", "速くて軽い物質", "бързо, по-леко вещество"], ["#ffb640", "heavy elements: gold, platinum", "schwere Elemente: Gold, Platin", "重い元素:金、白金", "тежки елементи: злато, платина"]],
    place: far(197.45, -23.38, 130e6), angle: [15, 20],
    captions: [
      ["Two neutron stars circle each other", "Zwei Neutronensterne umkreisen sich", "2つの中性子星が回り合います", "Две неутронни звезди обикалят една около друга"],
      ["They merge: gold and platinum fly out", "Sie verschmelzen: Gold und Platin fliegen heraus", "合体し、金と白金が飛び散ります", "Сливат се: злато и платина се разлитат"],
      ["LIGO on Earth felt space tremble", "LIGO auf der Erde spürte den Raum beben", "地上のLIGOが空間の震えを捉えました", "LIGO на Земята усети трептенето"],
      ["Telescopes then found the glow", "Teleskope fanden danach das Leuchten", "そして望遠鏡が光を見つけました", "После телескопите намериха светлината"],
    ],
    make(root) {
      const pair = [0, 1].map((i) => {
        const g = new THREE.Group();
        g.add(surface(ball(0.075), "float n = fbm(normalize(vP) * 6.0 + uTime * 0.7); float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0); gl_FragColor = vec4(mix(vec3(0.3, 0.55, 1.0), vec3(1.0), n * 1.4) * (0.7 + 0.6 * mu), 1.0);"), glow(i ? 0x9ac4ff : 0x7aa8ff, 0.75, { rays: 0.3 }));
        root.add(g);
        return g;
      });
      const trail = points(Math.round(2400 * HALF), 3, (i, r) => ({ p: [0, 0, 0], c: i % 2 ? "#8fc0ff" : "#c9a8ff", s: 0.035, a: [i % 2, r(), r(), r()] }),
        `float back = a.y; float ph = uA - back * 3.4; float rad = uB * (1.0 + back * 1.6) + (a.z - 0.5) * 0.05;
         p = vec3(cos(ph + a.x * 3.14159) * rad, sin(ph + a.x * 3.14159) * rad * 0.62, sin(ph + a.x * 3.14159) * rad * 0.5 + (a.w - 0.5) * 0.04);
         alpha = (1.0 - back) * uC; sz = 0.045 * (1.0 - back * 0.7);`);
      const waves = surface(new THREE.PlaneGeometry(5, 5), "float r = length(vP.xy); float w = sin(r * 22.0 - uTime * 9.0 + atan(vP.y, vP.x) * 2.0); gl_FragColor = vec4(vec3(0.3, 0.45, 1.0) * pow(max(w, 0.0), 6.0) * exp(-r * 1.3) * smoothstep(0.15, 0.4, r) * uA * 0.75, 1.0);", {}, SHELL);
      waves.rotation.x = -0.9;
      // the debris: many fine grains in uneven clumps and fingers, no two the same
      const clump = mulberry(13);
      const fingers = Array.from({ length: 70 }, () => ({ d: new THREE.Vector3(clump() * 2 - 1, clump() * 2 - 1, clump() * 2 - 1).normalize(), far: 0.55 + clump() * 0.75, wide: 0.06 + clump() * 0.22 }));
      const ejecta = points(Math.round(52000 * HALF), 11, (i, r) => {
        const f = fingers[Math.floor(r() * r() * fingers.length)];
        const loose = r() < 0.22;
        const d = loose ? new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize()
          : f.d.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(f.wide * 2)).normalize();
        const polar = Math.abs(d.y) > 0.62;
        const reach = loose ? r() : Math.min(1, f.far * (0.35 + 0.75 * Math.sqrt(r())));
        return { p: d.toArray(), c: polar ? (r() < 0.5 ? "#6aa8ff" : "#cfe6ff") : r() < 0.1 ? "#fff0b0" : r() < 0.3 ? "#ffd766" : r() < 0.65 ? "#ff5a2a" : "#ffa030", s: 0.015, a: [reach, r(), r() * r(), polar ? 1 : 0] };
      }, `float go = uA * (0.28 + 0.9 * a.x + 0.22 * a.w);
          vec3 d = p;
          p = d * go;
          float curl = uTime * 0.25 + a.y * 6.2832;
          p += 0.07 * go * vec3(sin(d.y * 11.0 + curl), sin(d.z * 13.0 - curl), sin(d.x * 12.0 + curl * 0.7));
          p.y *= 0.8 + 0.5 * a.w;
          float tw = pow(max(0.0, sin(uTime * 3.0 + a.y * 90.0)), 14.0) * step(0.93, fract(a.y * 17.0));
          col = col * (1.0 + 3.0 * tw) * (1.25 - 0.5 * a.x) + vec3(1.0) * exp(-uA * 5.0);
          sz = 0.007 + 0.028 * a.z + 0.03 * tw; alpha = uB * (0.25 + 0.75 * fract(a.y * 7.0));`);
      // on Earth: the two arms of LIGO, 4 km long, with their lasers; a dome with its telescope; a satellite that saw the gamma flash
      const tools = new THREE.Group();
      const ink = (hex, opacity = 1) => new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity });
      const poly = (list, hex, opacity) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(list.map((p) => new THREE.Vector3(...p))), ink(hex, opacity));
      const solid = (geometry, hex, edge) => {
        const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: hex }));
        mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 25), ink(edge, 0.8)));
        return mesh;
      };
      const ligo = new THREE.Group();
      const lasers = [];
      for (const [x, z] of [[1, 0], [0, -1]]) {
        const tube = solid(new THREE.BoxGeometry(x ? 0.62 : 0.035, 0.03, x ? 0.035 : 0.62), 0x8d93a6, 0xdfe6ff);
        tube.position.set(x * 0.31, 0, z * 0.31);
        const hut = solid(new THREE.BoxGeometry(0.075, 0.065, 0.075), 0x6a7088, 0xdfe6ff);
        hut.position.set(x * 0.64, 0.015, z * 0.64);
        const laser = glow(0xff4040, 0.1, { power: 1.4 });
        ligo.add(tube, hut, laser);
        lasers.push([laser, x, z]);
      }
      const corner = solid(new THREE.BoxGeometry(0.13, 0.09, 0.13), 0x7a8098, 0xdfe6ff);
      ligo.add(corner);
      ligo.position.set(-0.5, -1.05, 0.55);
      ligo.rotation.set(0.55, -0.6, 0);
      const dome = new THREE.Group();
      const house = solid(new THREE.CylinderGeometry(0.13, 0.14, 0.11, 20), 0x8890a4, 0xe8ecff);
      const cap = solid(new THREE.SphereGeometry(0.13, 24, 10, 0.35, Math.PI * 2 - 0.7, 0, Math.PI / 2), 0xc6cbda, 0x6a7090);
      cap.material.side = THREE.DoubleSide;
      cap.position.y = 0.055;
      const tube = solid(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 16), 0x3a4060, 0xaab4dd);
      tube.position.set(0.04, 0.11, 0);
      tube.rotation.z = -0.55;
      cap.rotation.y = -0.1;
      const sight = poly([[0.1, 0.22, 0], [0.5, 0.86, -0.5]], 0x8fd0ff, 0.6);
      dome.add(house, cap, tube, sight);
      dome.position.set(0.52, -1.02, 0.5);
      const probe = new THREE.Group();
      probe.add(solid(new THREE.BoxGeometry(0.1, 0.12, 0.1), 0xb08a40, 0xffe0a0));
      for (const s of [1, -1]) {
        const wing = solid(new THREE.BoxGeometry(0.2, 0.075, 0.008), 0x1c3470, 0x6a90ff);
        wing.position.x = s * 0.17;
        probe.add(wing);
      }
      probe.position.set(0.62, 0.86, 0.3);
      probe.rotation.set(0.3, -0.4, -0.35);
      tools.add(ligo, dome, probe);
      root.add(tools);
      const jetBody = "float along = vUv.y; float n = fbm(vec3(vUv.x * 18.0, along * 8.0 - uTime * 5.0, 1.0)); float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0); gl_FragColor = vec4(vec3(0.55, 0.75, 1.0) * pow(max(1.0 - along, 0.0), 1.2) * pow(mu, 1.5) * (0.4 + n) * uA * 1.6, 1.0);";
      const jets = [1, -1].map((s) => {
        const j = surface(new THREE.CylinderGeometry(0.12, 0.015, 1.7, 40, 1, true), jetBody, {}, SHELL);
        j.position.y = s * 0.85;
        if (s < 0) j.rotation.z = Math.PI;
        root.add(j);
        return j;
      });
      const flash = glow(0xfff2d8, 3.4, { rays: 0.7 });
      const heart = glow(0xffa040, 1.3);
      root.add(trail, waves, ejecta, flash, heart);
      let angle = 0, before = null;
      return (m, t, now) => {
        // one round of 24 seconds: circling, the merger, the detectors on Earth, the telescopes
        const c = Math.max(0, t) % 24;
        const loop = Math.min(c / 20, 1), merge = 0.34;
        const u = Math.min(1, loop / merge);
        const rad = 0.62 * Math.pow(1 - u * 0.97, 0.45);
        angle += (before === null ? 0 : clamp(now - before, 0, 0.1)) * (1.2 + 9 * u * u * u);
        before = now;
        const together = loop >= merge;
        const inspiral = (1 - m) * (together ? 0 : 1);
        pair.forEach((s, i) => {
          const a = angle + i * Math.PI;
          s.position.set(Math.cos(a) * rad, Math.sin(a) * rad * 0.62, Math.sin(a) * rad * 0.5);
          s.visible = inspiral > 0.5;
        });
        set(trail, "uA", angle);
        set(trail, "uB", rad);
        set(trail, "uC", inspiral);
        set(waves, "uA", (1 - m) * Math.max(together ? Math.max(0, 1 - (loop - merge) * 7) : u * u, smooth(c, 11, 12.5) * (1 - smooth(c, 16, 17.5)) * 0.7));
        const after = together ? Math.min(1, (loop - merge) / (1 - merge)) : 0;
        const grow = THREE.MathUtils.lerp(Math.pow(after, 0.55) * 1.2, 0.95 + 0.04 * Math.sin(now * 0.6), m);
        set(ejecta, "uA", grow);
        set(ejecta, "uB", THREE.MathUtils.lerp(together ? 1 - smooth(c, 22.5, 24) : 0, 1, m));
        jets.forEach((j) => set(j, "uA", (1 - m) * (together ? smooth(after, 0, 0.08) * (1 - smooth(after, 0.25, 0.5)) : 0)));
        set(flash, "uPower", (1 - m) * (together ? Math.exp(-after * 22) * 0.8 : 0));
        set(heart, "uPower", THREE.MathUtils.lerp(together ? 0.7 * (1 - after * 0.7) : 0.15 * u, 0.55, m));
        // the instruments come up when the story reaches the Earth
        const seen = smooth(c, 11, 12.5) * (1 - smooth(c, 22.5, 24));
        tools.visible = m < 0.5 && seen > 0.01;
        tools.position.y = (1 - seen) * -0.9;
        probe.visible = c > 16.5;
        sight.visible = c > 17.5;
        lasers.forEach(([laser, x, z]) => {
          const go = Math.abs(((now * 0.9 + (x ? 0 : 0.5)) % 2) - 1);
          laser.position.set(x * go * 0.62, 0.03, z * go * 0.62);
        });
        root.rotation.y = 0.22 * Math.sin(now * 0.13);
        return m > 0.5 ? 1 : stepAt(c, [6.8, 11.5, 17, 24]);
      };
    },
  });

  // ---------------------------------------------------------------- 2. a star comes too close to a black hole and is torn into a stream

  const tde = scene({
    name: "tde", second: "tdedisk", noteKey: "tdeNote",
    note: ["Artist's picture, not to scale: the real event took months.", "Künstlerische Darstellung, nicht maßstäblich: In Wirklichkeit dauerte das Monate.", "想像図(縮尺は正しくありません)。実際には何か月もかかりました。", "Художествено изображение, не в мащаб: в действителност отне месеци."],
    label: { name: ["AT2019qiz", "AT2019qiz", "AT2019qiz", "AT2019qiz"], ly: 215000000 },
    place: far(71.66, -10.23, 215e6), angle: [18, 24],
    captions: [
      ["A star comes too close to a black hole", "Ein Stern kommt einem Schwarzen Loch zu nah", "星がブラックホールに近づきすぎます", "Звезда идва твърде близо до черна дупка"],
      ["The near side is pulled harder: it stretches", "Die nahe Seite wird stärker gezogen: Er wird lang", "手前側が強く引かれ、星が伸びます", "Близката страна се тегли по-силно: тя се разтяга"],
      ["Half is flung away, half falls back", "Die Hälfte fliegt davon, die Hälfte fällt zurück", "半分は飛び去り、半分は戻ります", "Половината отлита, половината пада обратно"],
      ["The falling gas forms a glowing disc", "Das fallende Gas bildet eine glühende Scheibe", "落ちるガスは光る円盤に", "Падащият газ образува светещ диск"],
    ],
    make(root) {
      const plane = new THREE.Group();
      plane.rotation.x = -1.2;
      const hole = surface(ball(0.17), "gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);");
      const ring = glowRing(0.19);
      const inner = disc(0.22, 0.95, 0xfff0d0, 0xc22c10);
      plane.add(inner);
      // the light of the disc behind the hole, bent over and under it
      const arc = surface(new THREE.RingGeometry(0.19, 0.36, 128, 8), "float x = (length(vP.xy) - 0.19) / 0.17, ang = atan(vP.y, vP.x); float n = fbm(vec3(cos(ang + uTime * 0.9) * 4.0, sin(ang + uTime * 0.9) * 4.0, x * 5.0)); gl_FragColor = vec4(mix(vec3(1.0, 0.85, 0.6), vec3(0.8, 0.2, 0.05), x) * pow(max(1.0 - x, 0.0), 1.6) * (0.3 + 1.4 * n) * (0.25 + 0.75 * abs(sin(ang))) * uA * 1.3, 1.0);", {}, SHELL);
      const star = sunBall({ loops: 3, hot: 0xfff2c0, mid: 0xffa838, cool: 0xc04808, cells: 5, spots: 0 });
      const shine = glow(0xffb850, 1.0);
      // the stream: every piece flies on its own spiral, from where the star is torn
      const stream = points(Math.round(14000 * HALF), 23, (i, r) => ({ p: [0, 0, 0], c: r() < 0.5 ? "#ffd58a" : r() < 0.5 ? "#ff8a30" : "#ff5020", s: 0.03, a: [r(), r(), r(), i % 5 < 3 ? 0 : 1] }),
        `float age = uA - a.x * 0.55; float shown = step(0.0, age) * step(age, 1.6) * uB;
         float j = (a.y - 0.5) * (0.03 + age * 0.12);
         if (a.w < 0.5) { float k = clamp(age * (0.55 + a.z * 0.6), 0.0, 1.0); float rad = mix(0.62, 0.24, k) + j; float ph = 2.5 + age * (2.0 + 5.0 * k) + a.z * 0.25;
           p = vec3(cos(ph) * rad, sin(ph) * rad, j * 0.7); }
         else { float ph = 2.5 + age * 0.55 + a.z * 0.12; float rad = 0.62 + age * (0.5 + 0.6 * a.z); p = vec3(cos(ph) * rad + j, sin(ph) * rad + j, j); }
         alpha = shown * (1.0 - smoothstep(1.1, 1.6, age)); sz = 0.022 + 0.03 * a.z;`);
      plane.add(star, shine, stream);
      const heat = glow(0xff7a28, 2.6);
      root.add(heat, hole, ring, arc, plane);
      return (m, t, now) => {
        const loop = (Math.max(0, t) % 15) / 15;
        const come = Math.min(1, loop / 0.32);
        // in along a curve from the upper left, to the closest point
        const rad = 1.7 - 1.08 * Math.pow(come, 1.4), ph = 0.6 + come * 1.9;
        star.position.set(Math.cos(ph) * rad, Math.sin(ph) * rad, 0);
        const torn = smooth(loop, 0.2, 0.42);
        star.rotation.z = ph + 1.9;
        star.scale.set(0.11 * (1 + torn * 2.6), 0.11 * (1 - torn * 0.72), 0.11 * (1 - torn * 0.72));
        star.visible = m < 0.5 && loop < 0.4;
        shine.position.copy(star.position);
        set(shine, "uPower", star.visible ? 0.8 * (1 - torn) : 0);
        set(stream, "uA", loop < 0.27 ? -1 : (loop - 0.27) * 2.6);
        set(stream, "uB", (1 - m) * (1 - smooth(loop, 0.92, 1)));
        const fed = THREE.MathUtils.lerp(0.12 + 0.88 * smooth(loop, 0.35, 0.65) * (1 - smooth(loop, 0.93, 1) * 0.9), 1.15, m);
        set(inner, "uShow", fed);
        set(arc, "uA", fed);
        set(heat, "uPower", 0.18 * fed + 0.5 * (1 - m) * Math.exp(-Math.pow((loop - 0.55) * 9, 2)));
        set(ring, "uA", 0.4 + fed);
        plane.rotation.x = -1.2 + 0.35 * m;
        root.scale.setScalar(1 + 0.35 * m);
        root.rotation.z = -0.12 + 0.03 * Math.sin(now * 0.3);
        return m > 0.5 ? 3 : stepAt(loop, [0.22, 0.42, 0.62, 1]);
      };
    },
  });
  // the thin bright ring round a black hole: light that went round it once
  function glowRing(radius) {
    return surface(new THREE.RingGeometry(radius * 0.92, radius * 1.25, 128, 4), "float x = (length(vP.xy) - uR) / (uR * 0.07); gl_FragColor = vec4(vec3(1.0, 0.86, 0.6) * exp(-x * x) * uA, 1.0);", { uR: { value: radius } }, SHELL);
  }

  // ---------------------------------------------------------------- 3. WASP-12 b: a planet pulled out of shape, its gas flowing to its star

  const wasp12 = scene({
    name: "wasp12", second: "wasp12close", noteKey: "wasp12Note",
    note: ["Artist's picture: the gas is made visible, sizes and distance are not to scale.", "Künstlerische Darstellung: Das Gas ist sichtbar gemacht, Größen und Abstand sind nicht maßstäblich.", "想像図。ガスは見えるように描いてあり、大きさと距離の縮尺は正しくありません。", "Художествено изображение: газът е направен видим, размерите и разстоянието не са в мащаб."],
    label: { name: ["WASP-12 b", "WASP-12 b", "WASP-12 b", "WASP-12 b"], ly: 1400 },
    place: far(97.64, 29.67, 1400), angle: [15, 20],
    captions: [
      ["The star pulls the planet into an egg", "Der Stern zieht den Planeten zum Ei", "恒星が惑星を卵形に引きのばします", "Звездата разтегля планетата като яйце"],
      ["Its gas flows across to the star", "Sein Gas strömt hinüber zum Stern", "惑星のガスが恒星へ流れます", "Газът ѝ тече към звездата"],
      ["It gathers in a ring and spirals in", "Es sammelt sich im Ring und stürzt hinein", "ガスは輪になり、渦を巻いて落ちます", "Събира се в пръстен и пада навътре"],
      ["In a few million years the planet may be gone", "In einigen Millionen Jahren ist der Planet wohl weg", "数百万年後、惑星は消えるかもしれません", "След няколко милиона години планетата може да изчезне"],
    ],
    make(root) {
      const system = new THREE.Group();
      const star = sunBall({ loops: 6, hot: 0xfff8e0, mid: 0xffcf60, cool: 0xe07818, cells: 7, spots: 0 });
      star.scale.setScalar(0.46);
      star.position.set(-0.48, 0.12, -0.15);
      const starLight = glow(0xffc060, 2.4, { power: 0.75 });
      starLight.position.copy(star.position);
      const planet = new THREE.Group();
      planet.position.set(0.62, -0.14, 0.15);
      // the egg: drawn out towards the star (local +x points to it)
      const egg = "float tip = max(p.x / 0.2, 0.0); p.x *= 1.12 + 0.55 * tip * tip * tip; p.yz *= 1.0 - 0.3 * tip * tip;";
      const body = surface(ball(0.2), `
        vec3 d = normalize(vP); float lat = d.y;
        float w = fbm(d * 3.0 + uTime * 0.05);
        float band = fbm(vec3(lat * 7.0 + w * 1.8, w * 2.0, d.z * 0.7 + uTime * 0.03));
        float day = smoothstep(-0.25, 0.9, d.x);
        vec3 dark = mix(vec3(0.09, 0.02, 0.02), vec3(0.38, 0.1, 0.04), band);
        vec3 lit = mix(vec3(0.9, 0.25, 0.04), vec3(1.0, 0.85, 0.45), smoothstep(0.35, 0.75, band));
        float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0);
        gl_FragColor = vec4(mix(dark, lit, day) * (0.45 + 0.65 * mu) + vec3(1.0, 0.35, 0.08) * pow(1.0 - mu, 3.0) * (0.3 + day), 1.0);`, {}, {}, egg);
      planet.add(body);
      planet.lookAt(0, 0, 0);
      const way = star.position.clone().sub(planet.position);
      planet.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), way.clone().normalize());
      const air = surface(ball(0.235), "float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0); gl_FragColor = vec4(vec3(1.0, 0.45, 0.15) * pow(1.0 - mu, 1.6) * smoothstep(0.0, 0.4, mu) * 1.6, 1.0);", {}, ADD, egg);
      planet.add(air);
      const tip = planet.position.clone().addScaledVector(way.clone().normalize(), 0.33);
      const mid = tip.clone().lerp(star.position, 0.45).add(new THREE.Vector3(0.02, -0.5, 0.2));
      const gas = points(Math.round(9000 * HALF), 31, (i, r) => ({ p: [0, 0, 0], c: r() < 0.6 ? "#ff8a30" : "#ffd080", s: 0.025, a: [r(), r(), r(), r()] }),
        `float u = fract(a.x + uTime * (0.07 + 0.04 * a.w));
         vec3 q = mix(mix(uFrom, uMid, u), mix(uMid, uTo, u), u);
         float wide = (1.0 - u) * 0.05 + u * 0.13;
         float ang = a.y * 6.2832 + u * 9.0;
         q += vec3(cos(ang), sin(ang) * 0.6, sin(ang)) * wide * sqrt(a.z);
         p = q; col = mix(col, vec3(1.0, 0.9, 0.6), u * 0.7);
         float knot = pow(0.5 + 0.5 * sin(u * 38.0 - uTime * 5.0), 6.0);
         alpha = smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.88, 1.0, u)) * (0.45 + 0.9 * knot); sz = 0.015 + 0.024 * a.w + 0.012 * knot;`,
        { uFrom: { value: tip }, uMid: { value: mid }, uTo: { value: star.position.clone().add(new THREE.Vector3(0.545, -0.117, 0.352)) } });
      gas.material.vertexShader = "uniform vec3 uFrom, uMid, uTo;\n" + gas.material.vertexShader;
      // the gas that has arrived goes round the star, closer and closer
      const orbit = points(Math.round(5000 * HALF), 33, (i, r) => ({ p: [0, 0, 0], c: r() < 0.5 ? "#ffb050" : "#ffe0a0", s: 0.02, a: [r(), r(), r(), r()] }),
        `float u = fract(a.x + uTime * 0.055);
         float rad = 0.66 - 0.17 * u + (a.y - 0.5) * 0.1 * (0.3 + u);
         float ang = -0.6 - u * 9.0 - (a.z - 0.5) * 0.25;
         p = uStar + rad * vec3(cos(ang), sin(ang) * 0.315, -sin(ang) * 0.949);
         float knot = pow(0.5 + 0.5 * sin(ang * 5.0 + u * 12.0), 4.0);
         alpha = smoothstep(0.0, 0.05, u) * (1.0 - u * 0.75) * (0.35 + 0.8 * knot); sz = 0.012 + 0.022 * a.w;`,
        { uStar: { value: star.position.clone() } });
      orbit.material.vertexShader = "uniform vec3 uStar;\n" + orbit.material.vertexShader;
      // the gas that has gathered round the star
      const around = disc(0.56, 0.95, 0xffb050, 0x70180a);
      around.position.copy(star.position);
      around.rotation.x = -1.25;
      const planetTag = tag(["planet: one year = 1 day", "Planet: ein Jahr = 1 Tag", "惑星:1年は約1日", "планета: година = 1 ден"], "#ffc890", 0.085);
      planetTag.position.copy(planet.position).add(new THREE.Vector3(isMobile ? -0.22 : 0.05, 0.36, 0.2));
      const starTag = tag(["its star", "sein Stern", "主星", "звездата ѝ"], "#ffe2a8", 0.085);
      starTag.position.copy(star.position).add(new THREE.Vector3(0, 0.7, 0.2));
      system.add(star, starLight, planet, gas, orbit, around, planetTag, starTag);
      root.add(system);
      return (m, t, now) => {
        star.material.uniforms.uTime.value = now;
        set(around, "uShow", 0.35);
        body.rotation.x = Math.sin(now * 0.2) * 0.1;
        system.scale.setScalar(1 + 1.0 * m);
        system.position.set(-0.62 * 1.7 * m, 0.14 * 1.7 * m, -0.4 * m);
        system.rotation.y = 0.3 * Math.sin(now * 0.16);
        const c = t % 24;
        planet.scale.setScalar(1 - 0.45 * smooth(c, 18, 22) * (1 - smooth(c, 23, 24)));
        return stepAt(c, [6, 12, 18, 24]);
      };
    },
  });

  // ---------------------------------------------------------------- 4. HD 189733 b: a deep blue world where glass may rain sideways

  const hd189 = scene({
    name: "hd189", second: "hd189rain", noteKey: "hd189Note",
    note: ["Artist's picture: the blue was measured, clouds and glass rain are a model.", "Künstlerische Darstellung: Das Blau ist gemessen, Wolken und Glasregen sind ein Modell.", "想像図。青色は測定されたもので、雲とガラスの雨はモデルです。", "Художествено изображение: синьото е измерено, облаците и стъкленият дъжд са модел."],
    label: { name: ["HD 189733 b", "HD 189733 b", "HD 189733 b", "HD 189733 b"], ly: 63 },
    place: far(300.18, 22.71, 64), angle: [15, 20],
    captions: [
      ["A planet as blue as the sea", "Ein Planet, blau wie das Meer", "海のように青い惑星", "Планета, синя като море"],
      ["But the blue is not water", "Doch das Blau ist kein Wasser", "でも青いのは水ではありません", "Но синьото не е вода"],
      ["We dive into its air", "Wir tauchen in seine Lufthülle", "大気の中へ飛び込みます", "Гмуркаме се във въздуха му"],
      ["Winds of thousands of km per hour", "Stürme mit Tausenden km/h", "時速数千kmの暴風", "Ветрове с хиляди км/ч"],
      ["Here it may rain glass, sideways", "Hier regnet es wohl Glas, quer", "ここではガラスの雨が横に降るかもしれません", "Тук може би вали стъкло, настрани"],
    ],
    make(root) {
      const world = new THREE.Group();
      const body = surface(ball(0.66), `
        vec3 d = normalize(vP);
        float a = uTime * 0.05;
        vec3 q = vec3(d.x * cos(a) - d.z * sin(a), d.y, d.x * sin(a) + d.z * cos(a));
        vec3 warp = vec3(fbm(q * 2.6), fbm(q * 2.6 + 5.2), fbm(q * 2.6 + 9.1)) - 0.5;
        float band = fbm(vec3(q.y * 6.5 + warp.y * 3.0, warp.x * 2.0, warp.z * 2.0));
        float streak = fbm(vec3(q.x * 3.0, q.y * 22.0 + warp.x * 4.0, q.z * 3.0));
        vec3 col = mix(vec3(0.008, 0.035, 0.2), vec3(0.04, 0.2, 0.72), smoothstep(0.32, 0.62, band));
        col = mix(col, vec3(0.16, 0.48, 0.95), smoothstep(0.55, 0.78, band));
        col += vec3(0.55, 0.75, 1.0) * pow(smoothstep(0.52, 0.8, streak), 2.0) * 0.65;
        vec3 n = normalize(vN), v = normalize(vV), sun = normalize(vec3(-0.75, 0.25, 0.62));
        float lit = smoothstep(-0.18, 0.75, dot(n, sun));
        float mu = min(abs(dot(n, v)), 1.0);
        vec3 night = vec3(0.01, 0.015, 0.05) + vec3(0.5, 0.12, 0.03) * pow(smoothstep(0.55, 0.8, band), 2.0) * 0.5;
        gl_FragColor = vec4(mix(night, col * (0.55 + 0.75 * mu), lit) + vec3(0.25, 0.55, 1.0) * pow(1.0 - mu, 2.5) * (0.25 + lit), 1.0);`);
      const air = rim(0.705, 0x3a80ff, 0.55);
      // the rain: splinters of glass driven round the planet by the storm, in short streaks
      const rain = (() => {
        const random = mulberry(41), count = Math.round(2000 * HALF);
        const own = new Float32Array(count * 2 * 4), end = new Float32Array(count * 2), at = new Float32Array(count * 2 * 3);
        for (let i = 0; i < count; i++) {
          const a = [random(), random() * 1.8 - 0.9, random(), random()];
          own.set(a, i * 8);
          own.set(a, i * 8 + 4);
          end[i * 2 + 1] = 1;
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
        geometry.setAttribute("own", new THREE.BufferAttribute(own, 4));
        geometry.setAttribute("end", new THREE.BufferAttribute(end, 1));
        const lines = new THREE.LineSegments(geometry, new THREE.ShaderMaterial({
          ...ADD,
          uniforms: { uTime: { value: 0 }, uA: { value: 0 } },
          vertexShader: `uniform float uTime, uA; attribute vec4 own; attribute float end; varying float vAlpha; varying vec3 vCol;
            void main() {
              vec4 a = own; float y = a.y; float rad = 0.672 + a.z * 0.075; float cyl = sqrt(max(rad * rad - y * y * rad * rad, 0.0));
              float ph = a.x * 6.2832 + uTime * (0.5 + 0.55 * a.z) - end * (0.035 + 0.06 * a.w);
              vec3 p = vec3(sin(ph) * cyl, y * rad - end * 0.012 * (0.5 + a.w), cos(ph) * cyl);
              float glint = pow(max(0.0, sin(uTime * 3.0 + a.w * 90.0)), 10.0);
              vCol = mix(vec3(0.62, 0.82, 1.0), vec3(1.0), 1.0 - end) * (0.75 + 2.5 * glint);
              vAlpha = (1.0 - end * 0.95) * (0.3 + 0.7 * uA) * (0.35 + 0.65 * a.w);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            }`,
          fragmentShader: `varying float vAlpha; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol * vAlpha, 1.0); }`,
        }));
        lines.frustumCulled = false;
        return lines;
      })();
      world.add(body, air, rain);
      // the rain close by, as if one flew through it: long streaks and tumbling splinters in front of the planet
      const near = (() => {
        const random = mulberry(43), count = Math.round(1100 * HALF);
        const own = new Float32Array(count * 2 * 4), end = new Float32Array(count * 2), at = new Float32Array(count * 2 * 3);
        for (let i = 0; i < count; i++) {
          const v = [random(), random(), random(), random()];
          own.set(v, i * 8);
          own.set(v, i * 8 + 4);
          end[i * 2 + 1] = 1;
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
        geometry.setAttribute("own", new THREE.BufferAttribute(own, 4));
        geometry.setAttribute("end", new THREE.BufferAttribute(end, 1));
        const lines = new THREE.LineSegments(geometry, new THREE.ShaderMaterial({
          ...ADD,
          uniforms: { uTime: { value: 0 }, uA: { value: 0 } },
          vertexShader: `uniform float uTime, uA; attribute vec4 own; attribute float end; varying float vAlpha; varying vec3 vCol;
            void main() {
              vec4 a = own; float depth = a.z;
              float speed = 0.5 + 1.1 * depth;
              float u = fract(a.x + uTime * speed * 0.55);
              float gust = sin(uTime * 0.8 + a.y * 6.0) * 0.06;
              float len = 0.06 + 0.22 * depth * a.w;
              vec3 p = vec3(mix(2.3, -2.3, u) + end * len, (a.y - 0.5) * 4.4 - u * 0.7 + end * len * 0.16 + gust, -0.2 + depth * 1.7);
              float glint = pow(max(0.0, sin(uTime * 5.0 + a.w * 90.0 + a.x * 40.0)), 16.0);
              vCol = vec3(0.6, 0.8, 1.0) + vec3(2.5) * glint;
              vAlpha = (1.0 - end) * (0.16 + 0.5 * depth) * uA;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            }`,
          fragmentShader: `varying float vAlpha; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol * vAlpha, 1.0); }`,
        }));
        lines.frustumCulled = false;
        return lines;
      })();
      const shards = points(Math.round(500 * HALF), 45, (i, r) => ({ p: [0, 0, 0], c: r() < 0.5 ? "#cfe8ff" : "#ffffff", s: 0.02 + 0.03 * r() * r(), a: [r(), r(), r(), r()] }),
        `float u = fract(a.x + uTime * (0.2 + 0.45 * a.z));
         p = vec3(mix(2.3, -2.3, u), (a.y - 0.5) * 4.0 - u * 0.7 + 0.08 * sin(uTime * 3.0 + a.w * 30.0), -0.2 + a.z * 1.7);
         float flash = pow(max(0.0, sin(uTime * (3.0 + 4.0 * a.w) + a.w * 70.0)), 6.0);
         alpha = uA * (0.15 + 1.2 * flash); sz *= 0.6 + flash;`);
      world.rotation.z = -0.18;
      const sun = glow(0xffb060, 1.9, { rays: 0.8, power: 0.9 });
      sun.position.set(-1.35, 0.75, -1.2);
      // inside the air: a deep blue sky with banks of silicate cloud racing past in three distances, the star a dull disc behind the haze
      const sky = surface(new THREE.PlaneGeometry(16, 16), `
        vec2 q = vP.xy;
        float y = q.y;
        vec3 col = mix(vec3(0.16, 0.36, 0.72), vec3(0.01, 0.03, 0.14), smoothstep(-0.3, 2.2, y));
        col = mix(col, vec3(0.012, 0.03, 0.1), smoothstep(-0.2, -2.4, y));
        vec2 sunAt = q - vec2(-0.75, 0.85);
        float ds = length(sunAt);
        col += vec3(1.0, 0.72, 0.45) * (exp(-ds * ds * 26.0) * 0.9 + exp(-ds * 1.7) * 0.34);
        for (int i = 0; i < 3; i++) {
          float k = float(i);
          float speed = 0.25 + k * 0.4;
          vec2 p = vec2(q.x * (0.75 + k * 0.35) + uTime * speed, q.y * (1.9 + k * 0.5) + k * 7.0);
          vec2 warp = vec2(fbm(vec3(p * 0.8, uTime * 0.07)), fbm(vec3(p * 0.8 + 5.0, uTime * 0.07))) - 0.5;
          float n = fbm(vec3(p + warp * 1.6, k)) * 0.75 + fbm(vec3(p * 3.1 + warp * 3.0, k + 2.0)) * 0.25;
          float cover = smoothstep(0.46, 0.72, n) * smoothstep(1.7, 0.1, y + k * 0.5);
          float top = smoothstep(0.0, 0.09, n - (fbm(vec3(vec2(p.x, p.y + 0.22) + warp * 1.6, k)) * 0.75 + 0.12));
          vec3 cloud = mix(vec3(0.05, 0.11, 0.3), vec3(0.42, 0.6, 0.9), smoothstep(0.5, 0.82, n)) * (1.0 - k * 0.2);
          cloud += vec3(1.0, 0.85, 0.7) * top * exp(-ds * 0.8) * 0.45;
          col = mix(col, cloud, cover * 0.92);
        }
        // sheets of rain: fine slanted lines, far away
        float sheet = noise(vec3((q.x + q.y * 0.18) * 1.6 + uTime * 3.0, (q.y - q.x * 0.18) * 38.0, 1.0));
        col += vec3(0.5, 0.7, 1.0) * pow(sheet, 5.0) * 0.55 * smoothstep(1.6, -0.6, y);
        float flash = pow(max(0.0, sin(uTime * 0.9) * sin(uTime * 2.3)), 20.0);
        col += vec3(0.5, 0.65, 1.0) * flash * 0.35 * fbm(vec3(q * 1.4, floor(uTime)));
        gl_FragColor = vec4(col, uA);`, {}, { transparent: true, depthWrite: false });
      sky.position.z = -0.9;
      sky.renderOrder = 2;
      near.renderOrder = shards.renderOrder = 3;
      root.add(world, sun, sky, near, shards);
      return (m, t, now) => {
        // one round of 24 seconds: from space, the dive into the air, inside the storm, and out again
        const c = t % 24;
        const dive = Math.max(m, smooth(c, 8, 11) * (1 - smooth(c, 22, 24)));
        const inside = Math.max(m, smooth(c, 10, 11.6) * (1 - smooth(c, 21.5, 22.8)));
        rain.visible = false; // no rain out in space: it only falls inside the air
        set(near, "uA", inside);
        set(shards, "uA", inside);
        set(sky, "uA", inside);
        sky.visible = near.visible = shards.visible = inside > 0.01;
        if (now) rainSound?.(0.15 + 0.85 * inside);
        world.scale.setScalar(1 + 3.2 * dive * dive);
        world.position.set(0, -0.9 * dive * dive, -1.6 * dive);
        world.visible = sun.visible = inside < 0.99;
        world.rotation.x = 0.12 + 0.05 * Math.sin(now * 0.2);
        return m > 0.5 ? (c % 10 < 5 ? 3 : 4) : stepAt(c, [4, 8, 11.5, 17, 24]);
      };
    },
  });

  // the rings of Saturn across, from 1.20 to 2.36 radii of the planet, as one fine strip of 4096 values (colour and how dense),
  // after the pictures of Cassini: the faint C ring with its steps, the dense B ring, the Cassini Division, the A ring with the gaps
  // of Encke and Keeler, and the thin F ring. Mipmaps keep the thousands of ringlets calm at every distance.
  function ringStrip() {
    const W = 4096, data = new Uint8Array(W * 4), random = mulberry(131);
    const waves = [[37, 0.5], [113, 0.35], [331, 0.25], [911, 0.18], [1900, 0.14]].map(([n, k]) => ({ k, v: Array.from({ length: n + 2 }, () => random()), n }));
    const wave = (w, x) => {
      const at = x * w.n, i = Math.floor(at), f = at - i, e = f * f * (3 - 2 * f);
      return w.v[i] + (w.v[i + 1] - w.v[i]) * e;
    };
    const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const groove = [[57, 0.9], [190, 0.7], [520, 0.5]].map(([n, k]) => ({ k, v: Array.from({ length: n + 2 }, () => random()), n }));
    for (let i = 0; i < W; i++) {
      const x = i / (W - 1), R = 1.2 + 1.16 * x;
      let fine = 0.5;
      for (const w of waves) fine += (wave(w, x) - 0.5) * w.k;
      let c = [0, 0, 0], a = 0;
      if (R > 1.24 && R < 1.525) {
        c = mixc([92, 78, 66], [150, 128, 104], smooth(R, 1.24, 1.52));
        a = 0.1 + 0.12 * smooth(R, 1.24, 1.5) + (Math.sin(R * 260) > 0.75 ? 0.16 : 0) + (fine - 0.5) * 0.12;
      } else if (R >= 1.525 && R < 1.95) {
        c = mixc([168, 138, 108], [236, 214, 178], smooth(R, 1.53, 1.66));
        c = mixc(c, [250, 236, 206], smooth(R, 1.66, 1.75) * (1 - smooth(R, 1.84, 1.93)));
        c = mixc(c, [206, 182, 150], smooth(R, 1.86, 1.95));
        a = (R < 1.66 ? 0.62 : 0.94) + (fine - 0.5) * (R < 1.66 ? 0.9 : 0.35);
      } else if (R >= 1.95 && R < 2.027) {
        c = [120, 106, 94];
        a = 0.07 + (Math.abs(R - 1.99) < 0.006 ? 0.22 : 0) + (fine - 0.5) * 0.1;
      } else if (R >= 2.027 && R < 2.27) {
        c = mixc([214, 198, 176], [190, 184, 176], smooth(R, 2.03, 2.26));
        a = 0.7 + (fine - 0.5) * 0.4;
        if (R > 2.208 && R < 2.223) a = 0.03;
        if (R > 2.259 && R < 2.264) a = 0.04;
      } else if (R > 2.322 && R < 2.332) {
        c = [232, 232, 236];
        a = 0.6;
      }
      // ringlets: each of them a little brighter or darker, warmer or cooler than its neighbours, with thin dark lanes between
      const band = wave(groove[0], x), thin = wave(groove[1], x), hair = wave(groove[2], x);
      const lane = 1 - 0.75 * smooth(thin, 0.66, 0.8) - 0.35 * smooth(hair, 0.62, 0.82);
      const tone = (0.45 + 0.75 * fine) * (0.55 + 0.75 * band) * (0.75 + 0.25 * lane);
      const warm = (band - 0.5) * 0.5;
      data.set([Math.min(255, c[0] * tone * (1 + warm * 0.5)), Math.min(255, c[1] * tone), Math.min(255, c[2] * tone * (1 - warm * 0.6)), clamp(a * (0.55 + 0.45 * lane), 0, 0.97) * 255], i * 4);
    }
    const map = new THREE.DataTexture(data, W, 1, THREE.RGBAFormat);
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.magFilter = THREE.LinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = 8;
    map.needsUpdate = true;
    return map;
  }

  // ---------------------------------------------------------------- 5. the six-sided storm on the north pole of Saturn

  const hexagon = scene({
    name: "hexagon", second: "hexagontop", noteKey: "hexagonNote",
    note: ["Artist's picture after Cassini: the colours are enhanced.", "Künstlerische Darstellung nach Cassini: Die Farben sind verstärkt.", "カッシーニの観測にもとづく想像図。色は強調してあります。", "Художествено изображение по данни на Касини: цветовете са усилени."],
    label: { name: ["Saturn: the hexagon", "Saturn: das Sechseck", "土星の六角形", "Сатурн: шестоъгълникът"], where: ["at the north pole", "am Nordpol", "北極", "на северния полюс"] },
    place: saturnPlace, angle: [15, 20],
    captions: [
      ["Saturn and its rings of ice", "Saturn und seine Ringe aus Eis", "土星と氷の輪", "Сатурн и ледените му пръстени"],
      ["We fly up to the north pole", "Wir fliegen hinauf zum Nordpol", "北極へ向かいます", "Издигаме се към северния полюс"],
      ["A storm with six sides", "Ein Sturm mit sechs Ecken", "六角形の嵐", "Буря с шест ъгъла"],
      ["Wider than two Earths", "Breiter als zwei Erden", "地球2個より大きい", "По-широка от две Земи"],
    ],
    make(root) {
      const globe = new THREE.Group();
      const strip = ringStrip();
      // the hexagon: six straight walls of cloud round the pole, a second and third faint hexagon outside, small storms and the eye
      const HEX = `uniform float uDeep;
        float hexAt(vec3 d, out float r, out float lon) {
          float colat = acos(clamp(d.y, -1.0, 1.0));
          lon = atan(d.z, d.x);
          float turned = lon - uTime * 0.07;
          float sector = mod(turned, 1.0471976) - 0.5235988;
          float edge = 0.52 * cos(0.5235988) / cos(sector);
          float wob = (noise(vec3(cos(turned * 4.0) * 2.0, sin(turned * 4.0) * 2.0, colat * 14.0 - uTime * 0.1)) - 0.5) * 0.018;
          r = (colat + wob) / edge;
          return colat + wob - edge;
        }`;
      const body = surface(new THREE.SphereGeometry(0.62, isMobile ? 240 : 360, isMobile ? 160 : 240), `
        vec3 d = normalize(vP);
        float r, lon; float off = hexAt(d, r, lon);
        float w = fbm(d * 7.0), w2 = fbm(d * 23.0 + 4.0);
        float band = fbm(vec3(d.y * 15.0 + w * 1.1, 2.0, 3.0));
        float thin = noise(vec3(d.y * 90.0 + w2 * 3.0, 5.0, 1.0));
        vec3 col = mix(vec3(0.5, 0.36, 0.2), vec3(0.9, 0.76, 0.52), smoothstep(0.3, 0.68, band));
        col = mix(col, vec3(0.98, 0.9, 0.7), smoothstep(0.55, 0.75, thin) * 0.45);
        // towards the north the air turns blue-grey, as Cassini saw it
        col = mix(col, vec3(0.42, 0.5, 0.56), smoothstep(0.62, 0.94, d.y) * 0.75);
        float inside = 1.0 - smoothstep(-0.012, 0.012, off);
        if (inside > 0.0) {
          float spin = lon - uTime * (0.1 + 0.55 * exp(-r * 5.0)) + r * 6.0;
          vec2 q = vec2(cos(spin), sin(spin));
          float sw = fbm(vec3(q * (1.5 + r * 6.0), r * 7.0));
          float fil = fbm(vec3(q * (4.0 + r * 16.0), r * 22.0 + sw * 3.0));
          vec3 deep = mix(vec3(0.015, 0.07, 0.14), vec3(0.08, 0.34, 0.42), smoothstep(0.3, 0.68, sw));
          deep = mix(deep, vec3(0.42, 0.66, 0.62), smoothstep(0.55, 0.78, fil) * 0.8);
          deep = mix(deep, vec3(0.86, 0.72, 0.42), smoothstep(0.66, 0.98, r) * 0.75 * smoothstep(0.35, 0.65, fil));
          // many small round storms
          vec2 p2 = vec2(cos(lon - uTime * 0.1), sin(lon - uTime * 0.1)) * r;
          float cell = smoothstep(0.72, 0.84, noise(vec3(p2 * 11.0, 4.0)));
          deep = mix(deep, vec3(0.95, 0.96, 0.9), cell * 0.55 * smoothstep(0.2, 0.4, r));
          // the eye: a dark hole in a bright wall
          deep = mix(deep, vec3(0.004, 0.012, 0.03), 1.0 - smoothstep(0.05, 0.13, r));
          float wall = (r - 0.15) * 20.0;
          deep += vec3(0.95, 0.9, 0.75) * exp(-wall * wall) * (0.2 + 1.2 * fil);
          col = mix(col, deep, inside);
        }
        // the jet that makes the six sides: a bright golden wall with a dark trench inside and a blue one outside
        float flow = fbm(vec3(cos(lon - uTime * 0.3) * 16.0, sin(lon - uTime * 0.3) * 16.0, off * 90.0));
        float a1 = off * 42.0, a2 = (off + 0.035) * 55.0, a3 = (off - 0.033) * 60.0, a4 = (off - 0.085) * 70.0, a5 = (off - 0.14) * 70.0;
        col = mix(col, mix(vec3(0.72, 0.46, 0.18), vec3(1.0, 0.94, 0.7), smoothstep(0.36, 0.66, flow)), exp(-a1 * a1));
        col *= 1.0 - 0.6 * exp(-a2 * a2);
        col = mix(col, vec3(0.14, 0.3, 0.4), exp(-a3 * a3) * 0.75);
        col = mix(col, vec3(1.0, 0.86, 0.56), exp(-a4 * a4) * 0.55 * smoothstep(0.3, 0.7, flow));
        col = mix(col, vec3(0.3, 0.22, 0.16), exp(-a5 * a5) * 0.45);
        col *= 0.94 + 0.12 * noise(vec3(d.x * 40.0, d.y * 130.0, d.z * 40.0));
        // light: from the Sun, with the walls throwing their own small shadows
        vec3 n = normalize(vN);
        float lit = smoothstep(-0.15, 0.85, dot(d, uSun));
        float r2, lon2; float off2 = hexAt(normalize(d + uSun * 0.022), r2, lon2);
        float thrown = exp(-off2 * off2 * 1800.0) * (1.0 - exp(-off * off * 1800.0)) * uDeep;
        float mu = min(abs(dot(n, normalize(vV))), 1.0);
        float shade = 0.0;
        float t = -vP.y / (abs(uSun.y) < 0.02 ? 0.02 : uSun.y);
        if (t > 0.0) {
          float R = length((vP + uSun * t).xz) / 0.62;
          if (R > 1.24 && R < 2.34) shade = texture2D(uStrip, vec2((R - 1.2) / 1.16, 0.5)).a;
        }
        gl_FragColor = vec4(col * (0.07 + 1.18 * lit * (1.0 - 0.8 * shade) * (1.0 - 0.45 * thrown)) * (0.42 + 0.58 * mu) + vec3(0.45, 0.62, 0.9) * pow(1.0 - mu, 3.5) * lit * 0.65, 1.0);`,
        { uSun: { value: new THREE.Vector3(0, 1, 0) } }, {},
        `float r, lon; float off = hexAt(normalize(position), r, lon);
         float wall = exp(-off * off * 1600.0) * 0.012 + exp(-(off - 0.085) * (off - 0.085) * 3000.0) * 0.004;
         float hole = (1.0 - smoothstep(0.04, 0.2, r)) * 0.014;
         p *= 1.0 + (wall - hole) * uDeep;`);
      body.material.uniforms.uDeep = { value: 0 };
      body.material.uniforms.uStrip = { value: strip };
      body.material.vertexShader = body.material.vertexShader.replace("void main()", HEX + " void main()");
      body.material.fragmentShader = body.material.fragmentShader.replace("void main()", "uniform sampler2D uStrip; " + HEX + " void main()");
      const rings = surface(new THREE.RingGeometry(0.744, 1.4632, 360, 2), `
        float r = length(vP.xy), R = r / 0.62, ang = atan(vP.y, vP.x);
        vec4 ring = texture2D(uStrip, vec2((R - 1.2) / 1.16, 0.5));
        if (ring.a < 0.01) discard;
        float grain = noise(vec3(vP.xy * 300.0, 2.0));
        vec3 at = vec3(vP.x, 0.0, -vP.y);
        float b = dot(at, uSun), h = b * b - (dot(at, at) - 0.3844);
        float shade = b < 0.0 ? smoothstep(-0.015, 0.02, h) : 0.0;
        // seen against the Sun the thin parts glow, the dense ones stay dark
        float sheen = 1.0 + 0.28 * pow(abs(cos(ang + 0.7)), 6.0);
        float spoke = smoothstep(0.62, 0.8, noise(vec3(cos(ang - uTime * 0.12) * 9.0, sin(ang - uTime * 0.12) * 9.0, 1.0))) * smoothstep(1.6, 1.7, R) * (1.0 - smoothstep(1.85, 1.92, R));
        float twinkle = pow(max(0.0, sin(uTime * 2.0 + grain * 60.0)), 30.0) * step(0.82, grain);
        vec3 c = ring.rgb * sheen * (0.9 + 0.2 * grain + twinkle) * (1.0 - 0.22 * spoke) * (1.0 - 0.9 * shade);
        gl_FragColor = vec4(c * vec3(1.0, 0.88, 0.7) * 0.95, ring.a);`, { uSun: { value: new THREE.Vector3(0, 1, 0) } }, { side: THREE.DoubleSide, transparent: true, depthWrite: false });
      rings.material.uniforms.uStrip = { value: strip };
      rings.material.fragmentShader = "uniform sampler2D uStrip;\n" + rings.material.fragmentShader;
      // the single lumps of ice, each on its own way round (inner ones faster)
      const ice = points(Math.round(14000 * HALF), 35, (i, r) => {
        const R = i % 5 < 3 ? 1.54 + r() * 0.4 : i % 5 < 4 ? 2.03 + r() * 0.23 : 2.322 + r() * 0.01;
        return { p: [0, 0, 0], c: r() < 0.5 ? "#fff4dc" : r() < 0.5 ? "#d8e4ff" : "#e8c890", s: 0.012 + 0.016 * r() * r(), a: [r() * 6.2832, R * 0.62, r(), r()] };
      }, `float ang = a.x + uTime * 0.075 / pow(a.y, 1.5);
          p = vec3(cos(ang) * a.y, (a.z - 0.5) * 0.008, sin(ang) * a.y);
          alpha = 0.4 + 0.5 * pow(max(0.0, sin(uTime * 1.2 + a.w * 90.0)), 8.0);`);
      const sunAt = new THREE.Vector3(-0.93, 0.2, 0.3).normalize(), turn = new THREE.Quaternion();
      rings.rotation.x = -Math.PI / 2;
      globe.add(body, rings, ice);
      root.add(globe);
      return (m, t, now) => {
        // one round of 26 seconds: the whole planet with its rings, then up to the pole, and there it stays for a while
        const c = t % 26;
        const up = Math.max(m, smooth(c, 7, 13) * (1 - smooth(c, 23, 26)));
        globe.rotation.set(0.38 + 1.19 * up, 0, -0.3 * (1 - up));
        globe.rotation.y = 0.35 * Math.sin(now * 0.12) * (1 - up);
        globe.scale.setScalar(1 + 0.95 * up);
        globe.position.set(0, -0.06 * (1 - up), -0.7 * up);
        set(rings, "uA", up);
        body.material.uniforms.uDeep.value = 0.35 + 0.65 * up;
        turn.copy(globe.quaternion).invert();
        body.material.uniforms.uSun.value.copy(sunAt).applyQuaternion(turn);
        rings.material.uniforms.uSun.value.copy(body.material.uniforms.uSun.value);
        return m > 0.5 ? (c % 12 < 6 ? 2 : 3) : stepAt(c, [7, 13, 19, 26]);
      };
    },
  });

  // ---------------------------------------------------------------- 6. supernova 1987A: the shock runs into an old ring and lights it like pearls

  const sn1987a = scene({
    name: "sn1987a", second: "sn1987aflash", noteKey: "sn1987aNote",
    note: ["Artist's picture after Hubble and Webb: years pass in seconds.", "Künstlerische Darstellung nach Hubble und Webb: Jahre vergehen in Sekunden.", "ハッブルとウェッブの観測にもとづく想像図。数年が数秒で過ぎます。", "Художествено изображение по Хъбъл и Уеб: години минават за секунди."],
    label: { name: ["Supernova 1987A", "Supernova 1987A", "超新星1987A", "Свръхнова 1987A"], ly: 168000 },
    place: far(83.87, -69.27, 168000), angle: [15, 20],
    make(root) {
      const flat = new THREE.Group();
      flat.rotation.set(0.82, 0, -0.14);
      const ring = surface(new THREE.TorusGeometry(0.72, 0.035, 20, 200), "float ang = atan(vP.y, vP.x); float n = fbm(vec3(cos(ang) * 9.0, sin(ang) * 9.0, vP.z * 30.0 + uTime * 0.1)); float g = noise(vec3(vP.xy * 70.0, vP.z * 70.0)); float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0); gl_FragColor = vec4(mix(vec3(0.5, 0.1, 0.07), vec3(1.0, 0.6, 0.3), smoothstep(0.35, 0.7, n)) * (0.1 + 2.2 * n * n) * (0.4 + g) * mu * 1.2, 1.0);", {}, ADD);
      flat.add(ring, points(Math.round(3500 * HALF), 52, (i, r) => {
        const a = r() * 6.2832, d = 0.72 + (r() + r() + r() - 1.5) * 0.07;
        return { p: [Math.cos(a) * d, Math.sin(a) * d, (r() - 0.5) * 0.05], c: r() < 0.6 ? "#ffb070" : r() < 0.6 ? "#ff6080" : "#fff0c8", s: 0.012 + r() * r() * 0.03 };
      }, "alpha = 0.25 + 0.4 * a.y;"));
      // the wreck of the star: two ragged clouds of glowing gas, torn into threads
      const wreck = [1, -1].map((side) => {
        const w = surface(ball(0.15), "vec3 d = normalize(vP); vec3 q = d * 4.0 + uB; float n = fbm(q + vec3(fbm(q + 3.0), fbm(q + 7.0), fbm(q + 11.0)) * 2.0 - uTime * 0.05); float thread = pow(clamp(1.0 - abs(n - 0.5) * 5.0, 0.0, 1.0), 2.0); float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0); vec3 c = mix(vec3(0.45, 0.2, 1.0), vec3(1.0, 0.3, 0.5), smoothstep(0.4, 0.65, n)); gl_FragColor = vec4((c * (thread * 0.26 + 0.015) + vec3(1.0, 0.85, 0.9) * pow(thread, 4.0) * 0.08) * smoothstep(0.0, 0.5, mu), 1.0);", {}, SHELL, "p *= 1.0 + 0.7 * (fbm(position * 14.0) - 0.5);");
        set(w, "uB", side * 2.0);
        w.position.set(side * 0.04, side * 0.11, 0);
        w.scale.set(1, 1.15, 1);
        w.userData.side = side;
        root.add(w);
        return w;
      });
      const spots = [];
      const random = mulberry(51);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + (random() - 0.5) * 0.13;
        const g = glow(random() < 0.6 ? 0xffc078 : 0xff7a9a, 0.2 + random() * 0.14, { rays: random() < 0.25 ? 0.6 : 0.1 });
        g.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0);
        g.userData = { when: random(), a };
        flat.add(g);
        spots.push(g);
      }
      // the two faint larger rings, above and below (the three together look like an hourglass)
      for (const s of [1, -1]) {
        const outer = surface(new THREE.TorusGeometry(1.08, 0.014, 12, 200), "float ang = atan(vP.y, vP.x); gl_FragColor = vec4(vec3(0.75, 0.25, 0.2) * (0.25 + 0.55 * fbm(vec3(cos(ang) * 5.0, sin(ang) * 5.0, 1.0))), 1.0);", {}, ADD);
        outer.position.set(0.1 * s, 0.06 * s, 0.5 * s);
        flat.add(outer);
      }
      const debris = points(Math.round(11000 * HALF), 53, (i, r) => {
        const d = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
        const k = Math.cbrt(r());
        const lobe = i % 2 ? 1 : -1;
        return { p: [d.x * 0.13 * k + lobe * 0.035, d.y * 0.11 * k + lobe * 0.12 * k, d.z * 0.1 * k], c: r() < 0.45 ? "#8a5cff" : r() < 0.6 ? "#ff5a8a" : "#6ab0ff", s: 0.02 };
      }, "p *= uA * (1.0 + 0.08 * sin(uTime * 0.7 + a.x * 20.0)); sz = 0.02 + 0.03 * a.y; alpha = (0.04 + 0.1 * a.z) * smoothstep(1.0, 1.6, uA) + (0.18 + 0.3 * a.z) * (1.0 - smoothstep(1.0, 1.6, uA)) * 0.35;");
      const shock = rim(1, 0x7ab8ff, 1);
      const heart = glow(0xbfe0ff, 0.22);
      const flash = glow(0xfff4e0, 3.8, { rays: 1 });
      root.add(flat, debris, shock, heart, flash);
      return (m, t, now) => {
        // first view: the ring and its pearls; second: the explosion of 1987 and what it sends out, over and over
        const loop = (now % 9) / 9;
        const boom = m > 0.5;
        const k = boom ? Math.pow(loop, 0.6) : 1;
        debris.material.uniforms.uA.value = boom ? 0.2 + 2.4 * k : 1.35;
        for (const w of wreck) {
          const size = boom ? 0.15 + 2 * k : 1;
          w.scale.set(size, size * 1.15, size);
          w.position.set(w.userData.side * 0.04 * size, w.userData.side * 0.11 * size, 0);
          w.visible = !boom || loop < 0.62;
          w.rotation.y = now * 0.1;
        }
        shock.scale.setScalar(boom ? 0.05 + 0.68 * smooth(loop, 0, 0.75) : 0.63 + 0.025 * Math.sin(now * 0.8));
        set(shock, "uStrength", boom ? 1.2 * (1 - smooth(loop, 0.55, 0.8)) : 0.14);
        set(flash, "uPower", boom ? Math.exp(-loop * 11) * 1.6 : 0);
        for (const s of spots) {
          const lit = boom ? smooth(loop, 0.66 + s.userData.when * 0.2, 0.72 + s.userData.when * 0.2) : smooth(t, 1 + s.userData.when * 7, 2.2 + s.userData.when * 7);
          set(s, "uPower", lit * (0.85 + 0.3 * Math.sin(now * 2 + s.userData.a * 7)) + 0.05);
        }
        root.rotation.y = 0.2 * Math.sin(now * 0.12);
      };
    },
  });

  // ---------------------------------------------------------------- 7. Eta Carinae: two giant bubbles thrown out in the 1840s

  const etacar = scene({
    name: "etacar", second: "etacarblast", jumps: { etacarpair: [27, 39.5] }, noteKey: "etacarNote",
    note: ["Artist's picture after Hubble: colours enhanced.", "Künstlerische Darstellung nach Hubble: Farben verstärkt.", "ハッブルの観測にもとづく想像図。色は強調してあります。", "Художествено изображение по Хъбъл: цветовете са усилени."],
    label: { name: ["Eta Carinae", "Eta Carinae", "りゅうこつ座η星", "Ета от Кил"], ly: 7500 },
    place: far(161.26, -59.68, 7500), angle: [15, 20],
    captions: [
      ["A giant star, very restless", "Ein riesiger, unruhiger Stern", "不安定な巨大な星", "Огромна, неспокойна звезда"],
      ["Around 1840 it erupts", "Um 1840 bricht er aus", "1840年ごろ、大噴火", "Около 1840 г. избухва"],
      ["Gas shoots out to two sides", "Gas schießt nach zwei Seiten", "ガスが2方向に噴き出します", "Газът изригва на две страни"],
      ["Today: two huge bubbles", "Heute: zwei riesige Blasen", "今は2つの巨大な泡", "Днес: два огромни мехура"],
      ["We look inside: there are two stars", "Wir schauen hinein: Es sind zwei Sterne", "中をのぞくと、星は2つ", "Поглеждаме вътре: звездите са две"],
      ["One orbit takes 5.5 years, very stretched", "Ein Umlauf dauert 5,5 Jahre, lang gestreckt", "1周5.5年の細長い軌道", "Една обиколка: 5,5 години, много издължена"],
    ],
    make(root) {
      const body = new THREE.Group();
      body.rotation.set(0.35, 0, 0.75);
      const lumps = "float k = 1.0 + 0.2 * (fbm(position * 7.0) - 0.5) + 0.13 * abs(noise(position * 17.0) - 0.5) + 0.05 * noise(position * 41.0); p *= k;";
      const lobes = [1, -1].map((s) => {
        const lobe = surface(ball(0.48), `
          vec3 d = normalize(vP);
          vec3 warp = vec3(fbm(d * 3.0 + uB * 3.0), fbm(d * 3.0 + 4.7), fbm(d * 3.0 + 9.3)) - 0.5;
          float n = fbm(d * 6.0 + warp * 2.4 + uB * 3.0);
          float fine = noise(d * 34.0 + warp * 6.0);
          float puff = 1.0 - abs(noise(d * 12.0 + warp * 3.0) - 0.5) * 2.0;
          float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0);
          vec3 col = mix(vec3(0.07, 0.012, 0.015), vec3(0.62, 0.2, 0.09), smoothstep(0.3, 0.52, n));
          col = mix(col, vec3(1.0, 0.66, 0.36), smoothstep(0.5, 0.68, n));
          col += vec3(1.0, 0.93, 0.82) * pow(smoothstep(0.55, 0.9, n + puff * 0.18 - 0.05), 2.0) * 0.7;
          col *= 0.7 + 0.6 * fine;
          col *= 1.0 - 0.55 * smoothstep(0.82, 1.0, puff) * (1.0 - n);
          float waist = smoothstep(0.35, -0.95, d.y * uSide);
          col += vec3(1.0, 0.5, 0.18) * waist * (0.35 + 0.9 * n);
          float cap = smoothstep(0.45, 0.98, d.y * uSide);
          col = mix(col, vec3(0.45, 0.62, 1.0) * (0.25 + 1.2 * n * n), cap * 0.55);
          float limb = pow(1.0 - mu, 2.2);
          gl_FragColor = vec4(col * (0.4 + 0.7 * mu) + vec3(1.0, 0.45, 0.25) * limb * (0.4 + n), (0.95 - 0.35 * limb) * (1.0 - 0.94 * uA));`, { uSide: { value: s } }, { transparent: true }, lumps);
        const veil = surface(ball(0.535), `
          vec3 d = normalize(vP);
          float n = fbm(d * 8.0 + uB * 5.0 + vec3(0.0, uTime * 0.04, 0.0));
          float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0);
          float edge = pow(1.0 - mu, 1.4) * smoothstep(0.0, 0.3, mu);
          gl_FragColor = vec4(mix(vec3(1.0, 0.35, 0.2), vec3(0.4, 0.55, 1.0), smoothstep(0.2, 0.9, d.y * uSide)) * edge * smoothstep(0.42, 0.75, n) * 1.7 * (1.0 - 0.85 * uA), 1.0);`, { uSide: { value: s } }, ADD, lumps);
        lobe.add(veil);
        lobe.scale.set(0.86, 1.18, 0.86);
        lobe.userData.side = s;
        body.add(lobe);
        return lobe;
      });
      const skirt = points(Math.round(12000 * HALF), 61, (i, r) => {
        const ray = Math.floor(r() * 38), a = (ray / 38) * Math.PI * 2 + (r() - 0.5) * 0.11;
        const d = 0.12 + Math.pow(r(), 1.2) * (0.6 + ((ray * 37) % 11) / 11 * 0.55);
        return { p: [Math.cos(a) * d, (r() - 0.5) * 0.06 * d, Math.sin(a) * d], c: d < 0.45 ? "#ffb0d0" : r() < 0.6 ? "#b06aff" : "#ff5a70", s: 0.02 };
      }, "p *= uA; sz = 0.012 + 0.025 * a.y; alpha = uB * (0.2 + 0.5 * a.z) * (0.8 + 0.2 * sin(uTime * 1.5 + a.x * 30.0));");
      const star = glow(0xfff0d0, 1.0, { rays: 0.9 });
      const flash = glow(0xffd8a0, 3.6, { rays: 0.6 });
      // gas streaming out of the star along its axis while it erupts
      const spray = points(Math.round(7000 * HALF), 63, (i, r) => ({ p: [0, 0, 0], c: r() < 0.55 ? "#ffb060" : r() < 0.7 ? "#ff6a50" : "#ffe8c0", s: 0.02, a: [r(), r() * 6.2832, Math.sqrt(r()), r()] }),
        `float u = fract(a.x + uTime * (0.1 + 0.07 * a.w)); float side = a.w < 0.5 ? -1.0 : 1.0;
         float wide = sin(min(u * 1.15, 1.0) * 3.14159) * 0.45 * a.z + u * 0.08;
         p = vec3(cos(a.y) * wide, side * u * 1.1, sin(a.y) * wide) * max(uA, 0.05);
         alpha = uB * (1.0 - u) * 0.9; sz = 0.012 + 0.03 * a.w * a.w;`);
      body.add(skirt, spray);
      // inside: the two stars on their stretched orbit round the common centre of mass, and where their winds hit each other
      const pairGroup = new THREE.Group();
      pairGroup.rotation.x = -1.0;
      const big = sunBall({ loops: 4, hot: 0xfff4d0, mid: 0xffb048, cool: 0xc05010, cells: 6, spots: 0 });
      big.scale.setScalar(0.092);
      const small = sunBall({ loops: 2, hot: 0xffffff, mid: 0x9ac4ff, cool: 0x3a60d0, cells: 8, spots: 0 });
      small.scale.setScalar(0.046);
      const bigGlow = glow(0xffc060, 0.9, { power: 0.7, rays: 0.4 }), smallGlow = glow(0x80b0ff, 0.6, { power: 0.8, rays: 0.5 });
      const ECC = 0.76, AXIS = 0.56;
      const orbitLine = (share, color) => {
        const list = Array.from({ length: 160 }, (_, i) => {
          const E = (i / 159) * Math.PI * 2;
          return new THREE.Vector3((Math.cos(E) - ECC) * AXIS * share, Math.sqrt(1 - ECC * ECC) * Math.sin(E) * AXIS * share, 0);
        });
        return new THREE.Line(new THREE.BufferGeometry().setFromPoints(list), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.6 }));
      };
      const winds = points(Math.round(5000 * HALF), 65, (i, r) => ({ p: [0, 0, 0], c: r() < 0.5 ? "#ffd0ff" : "#c8e0ff", s: 0.014, a: [r(), r(), r(), r()] }),
        `float u = fract(a.x + uTime * 0.45); float w = (a.y - 0.5) * 2.0;
         vec3 away = normalize(uSmall - uBig), side = vec3(-away.y, away.x, 0.0);
         p = uSmall - away * 0.06 + side * w * u * 0.5 + away * (w * w * 0.16 + u * u * 0.35) + vec3(0.0, 0.0, (a.z - 0.5) * 0.14 * u);
         alpha = uA * (1.0 - u) * 0.8; sz = 0.01 + 0.02 * a.w;`, { uBig: { value: new THREE.Vector3() }, uSmall: { value: new THREE.Vector3() } });
      winds.material.vertexShader = "uniform vec3 uBig, uSmall;\n" + winds.material.vertexShader;
      const bigTag = tag(["about 100 Suns heavy", "etwa 100 Sonnen schwer", "太陽の約100倍", "около 100 слънца"], "#ffd9a0", 0.085);
      const smallTag = tag(["hot companion", "heißer Begleiter", "高温の伴星", "горещ спътник"], "#b8d4ff", 0.085);
      pairGroup.add(orbitLine(0.3, 0xffb060), orbitLine(-0.7, 0x80b0ff), bigGlow, smallGlow, big, small, winds, bigTag, smallTag);
      root.add(body, star, flash, pairGroup);
      return (m, t, now) => {
        // one slow round: the star, the outburst, the bubbles growing, the sight of today, then a look inside at the two stars
        const c = t % 42;
        const out = smooth(c, 5, 19);
        const size = 0.07 + 0.93 * Math.pow(out, 0.75);
        const inside = smooth(c, 25, 29) * (1 - smooth(c, 40, 42));
        for (const lobe of lobes) {
          lobe.visible = c > 5;
          const open = size * (1 + 0.9 * inside);
          lobe.scale.set(0.86 * open, 1.18 * open, 0.86 * open);
          lobe.position.y = lobe.userData.side * 0.5 * open;
          lobe.material.depthWrite = inside < 0.01;
          set(lobe, "uB", lobe.userData.side);
          set(lobe, "uA", inside);
          set(lobe.children[0], "uB", lobe.userData.side);
          set(lobe.children[0], "uA", inside);
        }
        set(skirt, "uA", size);
        set(skirt, "uB", smooth(c, 7, 12) * (1 - inside));
        set(spray, "uA", size);
        set(spray, "uB", smooth(c, 4.5, 6) * (1 - 0.85 * smooth(c, 16, 21)) * (1 - inside));
        set(flash, "uPower", c > 4.8 ? Math.exp(-(c - 4.8) * 1.3) * 1.6 : 0);
        set(star, "uPower", (0.9 + 0.2 * Math.sin(now * (c < 5 ? 9 : 3.1)) + (c < 5 ? 0.4 * smooth(c, 3, 5) : 0)) * (1 - inside));
        body.rotation.y = t * 0.16;
        // Kepler's equation: fast when the two are close, slow when they are far apart
        pairGroup.visible = inside > 0.02;
        pairGroup.scale.setScalar(0.3 + 0.9 * inside);
        pairGroup.position.set(-0.3 * inside, 0, 0.3);
        const M = (now * 0.75) % (Math.PI * 2);
        let E = M;
        for (let k = 0; k < 7; k++) E -= (E - ECC * Math.sin(E) - M) / (1 - ECC * Math.cos(E));
        const x = (Math.cos(E) - ECC) * AXIS, y = Math.sqrt(1 - ECC * ECC) * Math.sin(E) * AXIS;
        big.position.set(x * 0.3, y * 0.3, 0);
        small.position.set(-x * 0.7, -y * 0.7, 0);
        bigGlow.position.copy(big.position);
        smallGlow.position.copy(small.position);
        big.material.uniforms.uTime.value = small.material.uniforms.uTime.value = now;
        winds.material.uniforms.uBig.value.copy(big.position);
        winds.material.uniforms.uSmall.value.copy(small.position);
        set(winds, "uA", inside);
        bigTag.position.set(0.02, isMobile ? -0.52 : -0.4, 0.2);
        smallTag.position.set(Math.min(small.position.x, 0.42), small.position.y + 0.16, 0.2);
        fade(bigTag, smooth(c, 28, 30) * inside);
        fade(smallTag, smooth(c, 28, 30) * inside);
        return c >= 25 ? (c < 33 ? 4 : 5) : stepAt(c, [4.8, 9, 18, 25]);
      };
    },
  });

  // ---------------------------------------------------------------- 8. the Bullet Cluster: the hot gas stays behind, the invisible mass flies on

  const bullet = scene({
    name: "bullet", second: "bulletmap", noteKey: "bulletNote",
    note: ["Artist's picture after Chandra and Hubble: pink is hot gas, blue shows where most of the mass is.", "Künstlerische Darstellung nach Chandra und Hubble: Rosa ist heißes Gas, Blau zeigt, wo die meiste Masse ist.", "チャンドラとハッブルにもとづく想像図。ピンクは高温ガス、青は質量の大部分がある場所です。", "Художествено изображение по Чандра и Хъбъл: розовото е горещ газ, синьото показва къде е повечето маса."],
    label: { name: ["Bullet Cluster", "Bullet-Cluster", "弾丸銀河団", "Куп Куршум"], ly: 3800000000 },
    legend: [["#ff5c8a", "hot gas (X-rays)", "heißes Gas (Röntgenlicht)", "高温ガス(X線)", "горещ газ (рентген)"], ["#4a86ff", "most of the mass: dark matter", "die meiste Masse: Dunkle Materie", "質量の大部分:暗黒物質", "повечето маса: тъмна материя"], ["#ffe2a8", "galaxies", "Galaxien", "銀河", "галактики"]],
    place: far(104.62, -55.95, 3.8e9), angle: [15, 21],
    captions: [
      ["Two giant groups of galaxies fly at each other", "Zwei Riesenhaufen aus Galaxien fliegen aufeinander zu", "2つの銀河の大集団が近づきます", "Две огромни групи галактики летят една към друга"],
      ["Each carries galaxies and hot gas (pink)", "Jeder trägt Galaxien und heißes Gas (rosa)", "どちらも銀河と高温ガス(ピンク)を持ちます", "Всяка носи галактики и горещ газ (розово)"],
      ["Crash! The gas bumps and stays behind", "Zusammenstoß! Das Gas prallt ab und bleibt zurück", "衝突!ガスはぶつかって取り残されます", "Сблъсък! Газът се удря и изостава"],
      ["The galaxies just fly on", "Die Galaxien fliegen einfach weiter", "銀河はそのまま通り抜けます", "Галактиките просто продължават"],
      ["But where is most of the weight?", "Aber wo steckt das meiste Gewicht?", "では重さの大部分はどこに?", "Но къде е повечето тегло?"],
      ["It bends the light behind it. There!", "Es verbiegt das Licht dahinter. Da ist es!", "背後の光を曲げる。そこです!", "То огъва светлината отзад. Ето го!"],
      ["Invisible, but heavy: dark matter (blue)", "Unsichtbar, aber schwer: Dunkle Materie (blau)", "見えないのに重い:暗黒物質(青)", "Невидимо, но тежко: тъмна материя (синьо)"],
    ],
    make(root) {
      const lerp2 = THREE.MathUtils.lerp;
      const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r());
      const cloud = (n, seed, colors, spread, sz) => points(Math.round(n * HALF), seed, (i, r) => ({ p: [gauss(r) * spread, gauss(r) * spread, gauss(r) * spread], c: colors[i % colors.length], s: sz }), "sz = scale * (0.6 + a.x); alpha = uA * (0.08 + 0.15 * a.y);");
      const sides = [-1, 1].map((s, i) => {
        const big = s < 0 ? 1.25 : 0.85;
        const dark = cloud(2600, 71 + i, ["#2a5cff", "#3c82ff", "#2040d0"], 0.14 * big, 0.11);
        // the gas of the small cluster takes the shape of a bullet with a bow in front
        const gas = points(Math.round(6000 * HALF), 75 + i, (k, r) => {
          const x = gauss(r), y = gauss(r), z = gauss(r);
          return { p: [x * 0.09 * big, y * 0.12 * big, z * 0.09 * big], c: k % 3 === 0 ? "#ff9a7a" : k % 3 === 1 ? "#ff3c78" : "#d83cb0", s: 0.05, a: [r(), r(), r(), 0] };
        }, "float bow = uB * uC; p.x -= uC * bow * p.y * p.y * 14.0; p.x += uC * uB * (a.z - 0.75) * 0.14 * step(0.5, a.z); sz = 0.025 + 0.05 * a.x; alpha = uA * (0.035 + 0.085 * a.y);");
        const galaxies = new THREE.Group();
        const rn = mulberry(79 + i);
        for (let k = 0; k < (i ? 18 : 30); k++) {
          const g = surface(new THREE.PlaneGeometry(1, 1), "vec2 q = vUv * 2.0 - 1.0; float r = length(q * vec2(1.0, 2.4)); float a = atan(q.y * 2.4, q.x); float arm = 0.6 + 0.4 * sin(a * 2.0 - r * 7.0 + uB); float light = exp(-r * r * 14.0) * 1.3 + exp(-r * 3.2) * arm * 0.55; gl_FragColor = vec4(mix(uTone, vec3(1.0), exp(-r * r * 20.0)) * light * (1.0 - smoothstep(0.7, 1.0, length(q))), 1.0);", { uTone: { value: new THREE.Color(k % 4 === 0 ? "#a8c8ff" : "#ffd090") } }, SHELL);
          g.position.set(gauss(rn) * 0.13 * big, gauss(rn) * 0.13 * big, gauss(rn) * 0.1 * big);
          g.rotation.set((rn() - 0.5) * 1.6, (rn() - 0.5) * 1.6, rn() * 6.2832);
          g.scale.setScalar((k < 2 ? 0.3 : 0.085 + rn() * rn() * 0.13) * big);
          set(g, "uB", rn() * 6.2832);
          galaxies.add(g);
        }
        const halo = surface(ball(0.3 * big), "float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0); gl_FragColor = vec4(vec3(0.12, 0.3, 1.0) * pow(mu, 3.0) * uA * 0.22, 1.0);", {}, ADD);
        dark.add(halo);
        const bow = surface(new THREE.SphereGeometry(0.24, 64, 32, 0, 6.2832, 0, 1.15), "float x = 1.0 - vUv.y; float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0); float n = fbm(normalize(vP) * 6.0 + uTime * 0.2); gl_FragColor = vec4(mix(vec3(1.0, 0.3, 0.6), vec3(1.0, 0.85, 0.9), pow(1.0 - mu, 2.0)) * (pow(1.0 - mu, 2.5) * 0.8) * (1.0 - smoothstep(0.0, 1.0, x)) * (0.3 + n) * uA, 1.0);", {}, SHELL);
        bow.rotation.z = s < 0 ? -Math.PI / 2 : Math.PI / 2;
        root.add(dark, gas, galaxies, bow);
        return { s, dark, gas, galaxies, bow, halo };
      });
      const shock = glow(0xff7ab0, 1.4);
      // far galaxies behind: their light is bent into short arcs where the heavy, unseen matter is
      const rb = mulberry(83);
      const behind = Array.from({ length: isMobile ? 70 : 110 }, () => {
        const g = surface(new THREE.PlaneGeometry(1, 1), "vec2 q = vUv * 2.0 - 1.0; float light = exp(-dot(q, q) * 4.0); gl_FragColor = vec4(vec3(0.75, 0.85, 1.0) * light * uA, 1.0);", {}, SHELL);
        g.position.set((rb() - 0.5) * 2.7, (rb() - 0.5) * 2.2, -0.5 - rb() * 0.3);
        g.userData.turn = rb() * 3.14;
        root.add(g);
        return g;
      });
      const names = {
        galaxies: [-1, 1].map(() => tag(["galaxies", "Galaxien", "銀河", "галактики"], "#ffe2a8", 0.1)),
        gas: tag(["hot gas", "heißes Gas", "高温ガス", "горещ газ"], "#ff9ac0", 0.1),
        dark: [-1, 1].map(() => tag(["invisible weight", "unsichtbares Gewicht", "見えない重さ", "невидимо тегло"], "#9fc0ff", 0.1)),
      };
      const question = tag(["?", "?", "?", "?"], "#ffffff", 0.34);
      root.add(shock, names.gas, ...names.galaxies, ...names.dark, question);
      return (m, t, now) => {
        // one round of 38 seconds, in calm steps; the second view shows the end of the story
        const c = m > 0.5 ? 34 : t % 38;
        const u = smooth(c, 0, 20);
        const hit = smooth(c, 10, 13);
        const found = smooth(c, 27, 30);
        for (const [i, k] of sides.entries()) {
          const x = k.s * lerp2(1.15, -0.75 * (k.s < 0 ? 0.9 : 1), u);
          const stuck = -k.s * 0.14;
          k.dark.position.x = k.galaxies.position.x = x;
          k.gas.position.x = lerp2(x, stuck, hit);
          set(k.dark, "uA", found);
          set(k.halo, "uA", found);
          set(k.gas, "uA", 1);
          set(k.gas, "uB", hit);
          k.gas.material.uniforms.uC.value = -k.s;
          k.bow.position.x = k.gas.position.x - k.s * 0.03;
          set(k.bow, "uA", hit * (k.s < 0 ? 0.55 : 1) * (1 - smooth(c, 20, 26) * 0.6));
          names.galaxies[i].position.set(x, 0.5, 0.2);
          fade(names.galaxies[i], (i === 0 || c > 14 ? 1 : 0) * smooth(c, 5, 6) * (1 - smooth(c, 23, 24)));
          names.dark[i].position.set(x, -0.5 - i * 0.14, 0.2);
          fade(names.dark[i], (i === 0 ? 1 : 0) * found);
        }
        names.gas.position.set(0, -0.42, 0.2);
        fade(names.gas, smooth(c, 5, 6) * (1 - smooth(c, 9, 10)) * 0 + smooth(c, 11, 12.5) * (1 - smooth(c, 23, 24)) + found);
        if (c < 10) {
          names.gas.position.set(sides[0].gas.position.x, -0.45, 0.2);
          fade(names.gas, smooth(c, 5, 6));
        }
        question.position.set(sides[0].galaxies.position.x, 0, 0.4);
        fade(question, smooth(c, 22.5, 23.5) * (1 - found));
        // the bending: each far galaxy near a heavy knot is drawn out along a circle round it
        const bend = smooth(c, 24.5, 28);
        for (const g of behind) {
          let near = 0, ang = 0;
          for (const k of sides) {
            const dx = g.position.x - k.dark.position.x, dy = g.position.y - k.dark.position.y, d = Math.hypot(dx, dy);
            const w = Math.exp(-Math.pow((d - 0.42) * 3.2, 2));
            if (w > near) (near = w), (ang = Math.atan2(dy, dx));
          }
          const pull = near * bend;
          g.rotation.z = pull > 0.15 ? ang + Math.PI / 2 : g.userData.turn;
          g.scale.set(0.05 + 0.16 * pull, 0.05 - 0.025 * pull, 1);
          set(g, "uA", smooth(c, 23, 25) * (0.5 + 0.8 * pull));
        }
        set(shock, "uPower", (1 - m) * Math.exp(-Math.pow((c - 11.3) * 1.1, 2)) * 0.3);
        root.rotation.y = 0.12 * Math.sin(now * 0.15);
        root.scale.setScalar(isMobile ? 0.74 : 1);
        return stepAt(c, [5, 10, 15, 22, 24.5, 28.5, 38]);
      };
    },
  });

  // ---------------------------------------------------------------- 9. the Fermi bubbles: two huge lobes of gamma rays above and below our Galaxy

  const fermi = scene({
    name: "fermi", second: "fermiburst", noteKey: "fermiNote",
    note: ["Artist's picture: the bubbles shine in gamma rays, which the eye cannot see.", "Künstlerische Darstellung: Die Blasen leuchten in Gammastrahlen, die das Auge nicht sieht.", "想像図。泡は目に見えないガンマ線で光っています。", "Художествено изображение: мехурите светят в гама-лъчи, невидими за окото."],
    label: { name: ["Fermi bubbles", "Fermi-Blasen", "フェルミ・バブル", "Мехурите на Ферми"], ly: 26000 },
    legend: [["#d45cff", "gamma-ray bubbles, each 25,000 light years high", "Gammablasen, je 25.000 Lichtjahre hoch", "ガンマ線の泡(高さ各25,000光年)", "гама мехури, всеки висок 25 000 св.г."], ["#5be3a0", "we are about here", "ungefähr hier sind wir", "私たちはこのあたり", "ние сме приблизително тук"]],
    place: far(266.42, -29.01, 26000), angle: [15, 21],
    captions: [
      ["This is our own galaxy, the Milky Way", "Das ist unsere Galaxie, die Milchstraße", "これが私たちの天の川銀河です", "Това е нашата галактика, Млечният път"],
      ["Something violent happens in the centre", "Im Zentrum passiert etwas Gewaltiges", "中心で激しい出来事が起こります", "В центъра става нещо мощно"],
      ["Two bubbles grow out of it", "Zwei Blasen wachsen heraus", "2つの泡がふくらみます", "От него растат два мехура"],
      ["Today each is 25,000 light years high", "Heute ist jede 25.000 Lichtjahre hoch", "今の高さはそれぞれ2万5千光年", "Днес всеки е висок 25 000 св.г."],
    ],
    make(root) {
      const galaxy = points(Math.round(52000 * HALF), 83, (i, r) => {
        const bulge = i % 6 === 0;
        const d = bulge ? Math.pow(r(), 2) * 0.22 : 0.08 + Math.pow(r(), 0.8) * 1.05;
        const arm = bulge ? r() * 6.283 : (i % 4) * 1.5708 + Math.log(d + 0.12) * 2.6 + (r() - 0.5) * (r() < 0.75 ? 0.55 : 3.1);
        const c = bulge ? (r() < 0.5 ? "#ffd9a0" : "#fff0d0") : r() < 0.07 ? "#ff7a9a" : d < 0.4 ? "#ffe0b8" : r() < 0.55 ? "#9ac0ff" : "#dce8ff";
        return { p: [Math.cos(arm) * d, (r() - 0.5) * (bulge ? 0.13 : 0.035), Math.sin(arm) * d], c, s: 0.014 };
      }, "float ang = uTime * 0.05; p = vec3(p.x * cos(ang) - p.z * sin(ang), p.y, p.x * sin(ang) + p.z * cos(ang)); sz = 0.008 + 0.022 * a.x * a.x; alpha = (0.3 + 0.55 * a.y) * (1.0 - 0.6 * uB);");
      const bubbles = [1, -1].map((s) => {
        const b = surface(ball(0.47), `
          vec3 d = normalize(vP);
          vec3 flow = vec3(0.0, -uTime * 0.12 * uSide, uSide * 4.0);
          vec3 warp = vec3(fbm(d * 2.5 + flow), fbm(d * 2.5 + 5.1), fbm(d * 2.5 + 8.7)) - 0.5;
          float n = fbm(d * 4.0 + warp * 2.5 + flow);
          float thread = pow(clamp(1.0 - abs(fbm(d * 7.0 + warp * 3.0 + flow) - 0.5) * 6.0, 0.0, 1.0), 3.0);
          float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0);
          float edge = pow(1.0 - mu, 2.0) * smoothstep(0.0, 0.2, mu);
          float ring = pow(max(0.0, sin(length(vP - vec3(0.0, -0.47 * uSide, 0.0)) * 18.0 - uTime * 5.0)), 4.0) * uA;
          float tip = smoothstep(0.2, 1.0, d.y * uSide);
          vec3 col = mix(vec3(0.95, 0.2, 0.75), vec3(0.3, 0.2, 1.0), tip);
          vec3 light = col * (edge * 2.3 + 0.05 + pow(n, 3.0) * 0.7 + thread * 0.55 + ring * 0.7) + vec3(0.6, 0.8, 1.0) * edge * edge * 1.6;
          gl_FragColor = vec4(light * 0.85, 1.0);`, { uSide: { value: s } }, ADD, "p *= 1.0 + 0.13 * (fbm(position * 5.0) - 0.5);");
        const photons = points(Math.round(2600 * HALF), 85 + s, (i, r) => ({ p: [0, 0, 0], c: r() < 0.5 ? "#ff8ae8" : "#b8a0ff", s: 0.018, a: [r(), r() * 6.2832, Math.sqrt(r()), r()] }),
          `float u = fract(a.x + uTime * (0.05 + 0.06 * a.w)); float y = (u * 2.0 - 1.0) * 0.47;
           float wide = sqrt(max(0.0, 0.2209 - y * y)) * a.z * 0.92;
           p = vec3(cos(a.y) * wide, y * uB, sin(a.y) * wide);
           alpha = sin(u * 3.14159) * 0.55; sz = 0.01 + 0.022 * a.w * a.w;`, { uB: { value: s } });
        const inner = new THREE.Mesh(b.geometry, b.material); // a second skin inside gives the bubble its depth
        inner.scale.setScalar(0.66);
        inner.rotation.y = 2;
        b.add(photons, inner);
        b.userData.inner = inner;
        b.userData.side = s;
        root.add(b);
        return b;
      });
      // the glow of the disc itself, with its spiral arms
      const haze = surface(new THREE.CircleGeometry(1.15, 96), "float r = length(vP.xy), a = atan(vP.y, vP.x); float arm = 0.5 + 0.5 * sin(a * 4.0 - log(r + 0.12) * 10.4 + uTime * 0.2); float n = fbm(vec3(vP.xy * 7.0, 1.0)); vec3 c = mix(vec3(1.0, 0.82, 0.55), vec3(0.35, 0.5, 1.0), smoothstep(0.1, 0.6, r)); gl_FragColor = vec4(c * exp(-r * 2.6) * (0.15 + 0.85 * arm * arm) * (0.4 + n) * 0.75 * (1.0 - smoothstep(0.9, 1.15, r)), 1.0);", {}, SHELL);
      haze.rotation.x = -Math.PI / 2;
      root.add(haze);
      const core = glow(0xfff0d0, 0.8, { rays: 0.5 });
      const sun = glow(0x5be3a0, 0.16);
      // the beams from the centre when it all begins
      const beams = points(Math.round(3000 * HALF), 87, (i, r) => ({ p: [0, 0, 0], c: r() < 0.5 ? "#d8c0ff" : "#ff9ae0", s: 0.02, a: [r(), r() * 6.2832, r(), r()] }),
        `float u = fract(a.x + uTime * (0.35 + 0.2 * a.w)); float side = a.w < 0.5 ? -1.0 : 1.0; float wide = a.z * (0.012 + u * 0.09);
         p = vec3(cos(a.y) * wide, side * u * 1.15, sin(a.y) * wide); alpha = uA * (1.0 - u); sz = 0.014 + 0.02 * a.w;`);
      // where we are: a ring round the Sun, a line up to the words, and the name of the Galaxy
      const here = surface(new THREE.RingGeometry(0.045, 0.062, 48), "gl_FragColor = vec4(vec3(0.36, 0.95, 0.65) * uA, 1.0);", {}, { ...SHELL, depthTest: false });
      const stick = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0.3, 0)]), new THREE.LineBasicMaterial({ color: 0x5be3a0, depthTest: false }));
      const we = tag(["We are here", "Hier sind wir", "私たちはここ", "Ние сме тук"], "#7dffbd", 0.11);
      const ours = tag(["Our Milky Way", "Unsere Milchstraße", "私たちの天の川銀河", "Нашият Млечен път"], "#ffe2a8", 0.11);
      root.add(galaxy, core, sun, beams, here, stick, we, ours);
      return (m, t, now) => {
        const c = (t + 4.6 * m) % 26;
        const size = 0.05 + 0.95 * Math.pow(smooth(c, 7, 17), 0.7);
        for (const b of bubbles) {
          b.visible = c > 7;
          b.scale.set(0.56 * size, 0.62 * size, 0.56 * size);
          b.position.y = b.userData.side * 0.29 * size;
          b.userData.inner.rotation.y = -now * 0.35;
          set(b, "uA", smooth(c, 16, 18));
        }
        // the Sun is 26,000 light years from the centre, half of the way out; it stands to the front right, where one reads it well
        const ang = 0.75 + 0.18 * Math.sin(t * 0.2);
        sun.position.set(Math.cos(ang) * 0.6, 0, Math.sin(ang) * 0.6);
        here.position.copy(sun.position);
        here.rotation.x = -Math.PI / 2;
        here.scale.setScalar(1 + 0.35 * Math.sin(now * 4));
        set(here, "uA", 1);
        stick.position.copy(sun.position);
        we.position.copy(sun.position).add(new THREE.Vector3(isMobile ? -0.16 : 0, 0.36, 0));
        ours.position.set(0, -0.2 - 0.55 * size, 0.9);
        fade(ours, 0);
        set(beams, "uA", smooth(c, 4, 5) * (1 - smooth(c, 10, 14)));
        set(core, "uPower", 0.9 + (c > 4.5 ? 1.4 * Math.exp(-(c - 4.5) * 0.7) : 0));
        // turned all the way round and tipped: one sees that the disc is flat and the bubbles are round
        // first looked at from above, so that the spiral is seen; then tipped, so that one sees the bubbles stand out of the flat disc
        const tip = smooth(c, 6, 10) * (1 - smooth(c, 24.5, 26));
        root.rotation.set(THREE.MathUtils.lerp(0.95, 0.22 + 0.08 * Math.sin(t * 0.35), tip), 0.35 * Math.sin(t * 0.18), -0.08);
        root.scale.setScalar(1.18);
        galaxy.rotation.y = 0;
        set(galaxy, "uB", tip);
        haze.scale.setScalar(1 - 0.2 * tip);
        return stepAt(c, [4.5, 7.5, 16, 26]);
      };
    },
  });

  // ---------------------------------------------------------------- 10. a magnetar: the strongest magnets known, and the flash of 2004

  const magnetar = scene({
    name: "magnetar", second: "magnetarflash", noteKey: "magnetarNote",
    note: ["Artist's picture: a real neutron star is only about 20 km across.", "Künstlerische Darstellung: Ein echter Neutronenstern ist nur etwa 20 km groß.", "想像図。実際の中性子星の直径は約20 kmしかありません。", "Художествено изображение: истинската неутронна звезда е широка само около 20 км."],
    label: { name: ["Magnetar SGR 1806-20", "Magnetar SGR 1806-20", "マグネター SGR 1806-20", "Магнетар SGR 1806-20"], ly: 45000 },
    place: far(272.16, -20.41, 45000), angle: [15, 20],
    captions: [
      ["A dead star, only 20 km wide", "Ein toter Stern, nur 20 km groß", "直径わずか20 kmの星の残骸", "Мъртва звезда, широка само 20 км"],
      ["The strongest magnets in the universe", "Die stärksten Magnete im Weltall", "宇宙最強の磁石", "Най-силните магнити във Вселената"],
      ["The twisted field cracks the crust", "Das verdrehte Feld sprengt die Kruste", "ねじれた磁場が地殻を割ります", "Усуканото поле разкъсва кората"],
      ["The blast: more energy than the Sun gives in 100,000 years", "Der Ausbruch: mehr Energie als die Sonne in 100.000 Jahren", "太陽10万年分を超えるエネルギー", "Повече енергия, отколкото Слънцето дава за 100 000 г."],
      ["27 December 2004: its flash reached Earth", "27.12.2004: Sein Blitz erreicht die Erde", "2004年12月27日、閃光が地球に到達", "27.12.2004 г.: проблясъкът стига Земята"],
    ],
    make(root) {
      const star = new THREE.Group();
      const body = surface(ball(0.2), `
        vec3 d = normalize(vP);
        float n = fbm(d * 5.0 + uTime * 0.12);
        float crack = pow(max(1.0 - abs(noise(d * 8.0 + n * 2.0) - 0.5) * 2.0, 0.0), 9.0);
        float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0);
        vec3 col = mix(vec3(0.06, 0.1, 0.35), vec3(0.4, 0.65, 1.0), smoothstep(0.35, 0.7, n));
        col += vec3(1.0, 0.85, 0.95) * crack * (0.8 + 3.0 * uA);
        gl_FragColor = vec4(col * (0.55 + 0.65 * mu) + vec3(0.5, 0.6, 1.0) * pow(1.0 - mu, 2.0) * (1.0 + uA), 1.0);`);
      star.add(body);
      // the field: closed loops from pole to pole, twisted, with light running along them
      const field = new THREE.Group();
      const random = mulberry(91);
      for (let shell = 0; shell < 4; shell++) {
        const reach = [0.36, 0.55, 0.82, 1.12][shell], n = [14, 18, 18, 14][shell];
        for (let i = 0; i < n; i++) {
          const phi = (i / n) * Math.PI * 2 + shell * 0.4 + (random() - 0.5) * 0.35;
          const own = reach * (0.9 + 0.22 * random()), turn = 1.3 + random() * 0.5;
          const list = [];
          const from = Math.asin(Math.sqrt(Math.min(0.95, 0.195 / own)));
          for (let k = 0; k <= 56; k++) {
            const th = from + (Math.PI - 2 * from) * (k / 56);
            const r = own * Math.sin(th) ** 2;
            const twist = phi + (k / 56 - 0.5) * turn;
            const wav = 0.012 * Math.sin(k * 0.55 + i) * Math.sin(th);
            list.push(new THREE.Vector3((r + wav) * Math.sin(th) * Math.cos(twist), r * Math.cos(th), (r + wav) * Math.sin(th) * Math.sin(twist)));
          }
          const line = surface(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list), 140, 0.0016 + 0.0022 * random() * random(), 5), `
            float run = pow(0.5 + 0.5 * sin(vUv.x * 34.0 - uTime * 6.0 + uSeed), 8.0);
            float spark = pow(noise(vec3(vUv.x * 60.0 - uTime * 14.0, uSeed * 7.0, 1.0)), 6.0);
            float torn = smoothstep(0.0, 0.25, abs(vUv.x - 0.5) + (1.0 - uA) * 0.3);
            vec3 col = mix(vec3(0.35, 0.45, 1.0), vec3(0.95, 0.45, 1.0), uShell);
            gl_FragColor = vec4((col * (0.22 + run * 1.2) + vec3(1.0, 0.9, 1.0) * (spark * 1.6 + uA * 1.1 * torn)) * (1.0 - uShell * 0.4) * (0.4 + 0.6 * torn), 1.0);`,
            { uSeed: { value: random() * 6 }, uShell: { value: shell / 3 } }, ADD);
          line.userData.swing = random() * 6;
          field.add(line);
        }
      }
      // the arcs that snap off in the blast and fly away
      const loose = points(Math.round(9000 * HALF), 94, (i, r) => {
        const k = i % 26, seed = mulberry(700 + k);
        const axis = new THREE.Vector3(seed() * 2 - 1, (seed() * 2 - 1) * 0.6, seed() * 2 - 1).normalize();
        const t1 = new THREE.Vector3(seed() - 0.5, seed() - 0.5, seed() - 0.5).cross(axis).normalize();
        const ang = (r() - 0.5) * 1.5;
        const p = axis.clone().multiplyScalar(Math.cos(ang)).addScaledVector(t1, Math.sin(ang));
        return { p: p.toArray(), c: r() < 0.5 ? "#f0c8ff" : "#b8d0ff", s: 0.012, a: [seed(), r(), r(), r()] };
      }, "float go = uA * (0.6 + 0.8 * a.x); p *= 0.22 + go; p += (vec3(a.y, a.z, a.w) - 0.5) * 0.06 * (0.3 + go); alpha = uB * (0.35 + 0.65 * a.w); sz = 0.007 + 0.022 * a.z * a.z;");
      root.add(loose);
      star.add(field);
      const beamBody = "float along = vUv.y; float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0); gl_FragColor = vec4(vec3(0.55, 0.65, 1.0) * pow(max(1.0 - along, 0.0), 1.6) * pow(mu, 2.0) * (0.7 + uA), 1.0);";
      for (const s of [1, -1]) {
        const beam = surface(new THREE.CylinderGeometry(0.16, 0.02, 1.3, 32, 1, true), beamBody, {}, SHELL);
        beam.position.y = s * 0.82;
        if (s < 0) beam.rotation.z = Math.PI;
        star.add(beam);
      }
      const halo = glow(0x6a7cff, 1.7, { power: 0.55 });
      const flash = glow(0xffe8ff, 4.0, { rays: 1 });
      const wave = rim(1, 0xd8a0ff, 1);
      const sparks = points(Math.round(7000 * HALF), 93, (i, r) => ({ p: new THREE.Vector3(r() * 2 - 1, (r() * 2 - 1) * 0.55, r() * 2 - 1).normalize().toArray(), c: r() < 0.5 ? "#e0b0ff" : "#a8c8ff", s: 0.03 }),
        "p *= uA * (0.55 + 0.7 * a.x); sz = 0.015 + 0.035 * a.y; alpha = uB;");
      // our Earth, tiny and far: the flash arrives and lights up the top of its air
      const home = new THREE.Group();
      const earth = surface(ball(0.17), "vec3 d = normalize(vP); float land = smoothstep(0.52, 0.56, fbm(d * 2.6 + 3.0)); float cloud = smoothstep(0.55, 0.8, fbm(d * 5.0 + uTime * 0.02)); vec3 c = mix(vec3(0.02, 0.1, 0.35), vec3(0.16, 0.3, 0.1), land); c = mix(c, vec3(0.9), cloud); float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0); float lit = smoothstep(-0.3, 0.7, dot(normalize(vN), normalize(vec3(-0.5, 0.6, 0.6)))); gl_FragColor = vec4(c * (0.08 + lit) + vec3(0.3, 0.55, 1.0) * pow(1.0 - mu, 2.5) + vec3(0.85, 0.5, 1.0) * uA * (0.3 + pow(1.0 - mu, 1.5)) , 1.0);");
      const struck = glow(0xd8a0ff, 0.9, { power: 0 });
      const beam = points(Math.round(1600 * HALF), 95, (i, r) => ({ p: [0, 0, 0], c: r() < 0.5 ? "#e8c0ff" : "#ffffff", s: 0.02, a: [r(), r(), r(), r()] }),
        "float u = fract(a.x + uTime * 0.6); p = mix(vec3(0.0), vec3(0.62, -0.95, 0.5), u) + (vec3(a.y, a.z, a.w) - 0.5) * (0.05 + 0.25 * u); alpha = uA * sin(u * 3.14159);");
      const earthTag = tag(["Earth, about 45,000 light years away", "Erde, etwa 45.000 Lichtjahre weit", "地球(約4.5万光年先)", "Земята, на около 45 000 св.г."], "#cfe4ff", 0.085);
      home.position.set(0.62, -0.95, 0.5);
      home.add(earth, struck);
      earthTag.position.set(0.3, -1.22, 0.6);
      root.add(halo, star, sparks, wave, flash, home, beam, earthTag);
      return (m, t, now) => {
        // one round of 20 seconds: the star, its field, the field winds up until the crust breaks, the blast
        const c = m > 0.5 ? 11 + (Math.max(0, t) % 7) : Math.max(0, t) % 20;
        const wind = smooth(c, 8.5, 12.5) * (1 - smooth(c, 12.5, 12.7));
        const since = c - 12.5;
        const burst = since > 0 ? Math.exp(-since * 1.1) : 0;
        set(body, "uA", burst + wind * (0.35 + 0.25 * Math.sin(now * 23)));
        for (const o of star.children) if (o !== body && o !== field) set(o, "uA", burst);
        const grown = smooth(c, 4, 7);
        for (const line of field.children) {
          set(line, "uA", burst + wind * 0.25);
          const s = line.userData.swing;
          line.scale.setScalar((0.35 + 0.65 * grown) * (1 + wind * 0.05 * Math.sin(now * 19 + s) + burst * 0.3 * (0.6 + 0.4 * Math.sin(s * 9))));
        }
        set(flash, "uPower", since > 0 ? Math.exp(-since * 3.2) * 1.2 : 0);
        wave.scale.setScalar(0.22 + Math.max(0, since) * 0.55);
        set(wave, "uStrength", since > 0 ? Math.max(0, 1 - since / 2.6) : 0);
        set(sparks, "uA", 0.22 + Math.pow(Math.max(0, since), 0.6) * 0.6);
        set(sparks, "uB", since > 0 ? Math.max(0, 1 - since / 4.5) : 0);
        set(loose, "uA", Math.max(0, since) * 0.35);
        set(loose, "uB", since > 0 ? Math.max(0, 1 - since / 5) : 0);
        star.rotation.set(0.25, 0, 0.35);
        body.rotation.y = now * 2.2;
        field.rotation.y = now * 0.45 + wind * 0.9;
        const arrive = smooth(c, 15, 16) * (1 - smooth(c, 19, 20));
        home.visible = arrive > 0.01;
        home.scale.setScalar(arrive);
        set(beam, "uA", arrive * (1 - smooth(c, 18, 19)));
        set(earth, "uA", smooth(c, 16, 16.6) * Math.exp(-Math.max(0, c - 16.6) * 0.8));
        set(struck, "uPower", 1.2 * smooth(c, 16, 16.4) * Math.exp(-Math.max(0, c - 16.4) * 1.5));
        fade(earthTag, arrive);
        root.scale.setScalar(1 - 0.18 * arrive);
        return m > 0.5 ? 4 : stepAt(c, [4, 9, 13, 15.5, 20]);
      };
    },
  });

  const all = { kilonova, tde, wasp12, hd189, hexagon, sn1987a, etacar, bullet, fermi, magnetar };
  // the parts of the pictures, for the ten more in scenes20.js (not a picture itself: kept out of the list)
  Object.defineProperty(all, "kit", { value: { renderer, tag, fade, stepAt, sunBall, pick, points, surface, ball, glow, rim, disc, set, scene, far, SHELL, ADD, HALF, DEG, smooth, clamp } });
  return all;
}

// the second view of each picture: its name in the data of a discovery, and the picture it belongs to
export const SCENE_VIEWS = { kilonovagold: "kilonova", tdedisk: "tde", wasp12close: "wasp12", hd189rain: "hd189", hexagontop: "hexagon", sn1987aflash: "sn1987a", etacarblast: "etacar", etacarpair: "etacar", bulletmap: "bullet", fermiburst: "fermi", magnetarflash: "magnetar" };
