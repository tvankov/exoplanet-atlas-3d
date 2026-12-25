// The 3D pictures of ten discoveries (kilonova, a star torn apart, WASP-12 b, HD 189733 b, Saturn's hexagon, supernova 1987A, Eta Carinae,
// the Bullet Cluster, the Fermi bubbles, a magnetar). All are artist's pictures drawn by shaders and particles: colours are chosen to be
// readable, sizes and times are not to scale. Each picture is built round a sphere of about radius 1 that faces the camera (+z), and has a
// second view (userData.stage) for the later pages of its story. main.js puts them into EXHIBITS.

const LANGS = ["en", "de", "ja", "bg"];

export function makeScenes({ THREE, NOISE_GLSL, renderer, skyPoint, skyEye, saturnPlace, starSurface, mulberry, isMobile, degree, getLang, lightYears }) {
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
  function scene({ name, note, noteKey, label, legend, place, angle, tilt = [0, 0, 0], second, make }) {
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
        let mode = 0, want = 0, last = null;
        group.userData.stage = (view) => (want = view === second ? 1 : 0);
        group.userData.run = (t, now) => {
          const dt = last === null ? 0 : clamp(now - last, 0, 0.1);
          last = now;
          mode += clamp(want - mode, -dt / 1.6, dt / 1.6);
          clock(group, now);
          run(smooth(mode, 0, 1), t, now);
        };
        if (legend) group.userData.legend = legend.map(([color, ...words]) => [color, pick(words)]);
        group.userData.run(0, 0);
        return group;
      },
      step: (model, t, now) => model.userData.run(t, now),
    };
  }
  const far = (ra, dec, ly) => () => {
    const point = skyPoint({ ra, dec, ly });
    return { point, eye: skyEye(point) };
  };

  // ---------------------------------------------------------------- 1. a kilonova: two neutron stars become one, and gold flies out

  const kilonova = scene({
    name: "kilonova", second: "kilonovagold", noteKey: "kilonovaNote",
    note: ["Artist's picture, slowed down and not to scale: red and gold stand for the heavy elements.", "Künstlerische Darstellung, nicht maßstäblich: Rot und Gold stehen für die schweren Elemente.", "想像図(縮尺は正しくありません)。赤と金は重い元素を表します。", "Художествено изображение, не в мащаб: червеното и златното са тежките елементи."],
    label: { name: ["Kilonova GW170817", "Kilonova GW170817", "キロノバ GW170817", "Килонова GW170817"], ly: 130000000 },
    legend: [["#7fb4ff", "fast, lighter matter", "schnelle, leichtere Materie", "速くて軽い物質", "бързо, по-леко вещество"], ["#ffb640", "heavy elements: gold, platinum", "schwere Elemente: Gold, Platin", "重い元素:金、白金", "тежки елементи: злато, платина"]],
    place: far(197.45, -23.38, 130e6), angle: [15, 20],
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
      const ejecta = points(Math.round(26000 * HALF), 11, (i, r) => {
        const d = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
        const polar = Math.abs(d.y) > 0.62;
        return { p: d.toArray(), c: polar ? (r() < 0.5 ? "#6aa8ff" : "#b8dcff") : r() < 0.12 ? "#ffd766" : r() < 0.55 ? "#ff5a2a" : "#ffa030", s: 0.03, a: [r(), r(), r(), polar ? 1 : 0] };
      }, `float go = uA * (0.35 + 0.75 * a.x * a.x + 0.25 * a.w);
          float n = sin(p.x * 9.0 + a.y) * sin(p.y * 11.0) * sin(p.z * 8.0);
          p *= go * (1.0 + 0.35 * n); p.y *= 0.8 + 0.5 * a.w;
          float tw = pow(max(0.0, sin(uTime * 3.0 + a.z * 60.0)), 12.0) * step(0.88, a.y);
          col = col * (1.0 + 3.0 * tw) + vec3(1.0) * exp(-uA * 5.0);
          sz = 0.028 + 0.035 * a.z + 0.04 * tw; alpha = uB * (0.35 + 0.65 * a.z);`);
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
        const loop = (Math.max(0, t) % 16) / 16, merge = 0.42;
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
        set(waves, "uA", (1 - m) * (together ? Math.max(0, 1 - (loop - merge) * 7) : u * u));
        const after = together ? (loop - merge) / (1 - merge) : 0;
        const grow = THREE.MathUtils.lerp(Math.pow(after, 0.55) * 1.25, 0.95 + 0.04 * Math.sin(now * 0.6), m);
        set(ejecta, "uA", grow);
        set(ejecta, "uB", THREE.MathUtils.lerp(together ? 1 - smooth(after, 0.82, 1) : 0, 1, m));
        jets.forEach((j) => set(j, "uA", (1 - m) * (together ? smooth(after, 0, 0.08) * (1 - smooth(after, 0.3, 0.6)) : 0)));
        set(flash, "uPower", (1 - m) * (together ? Math.exp(-after * 14) * 1.5 : 0));
        set(heart, "uPower", THREE.MathUtils.lerp(together ? 0.8 * (1 - after) : 0.15 * u, 0.55, m));
        root.rotation.y = 0.25 * Math.sin(now * 0.13);
      };
    },
  });

  // ---------------------------------------------------------------- 2. a star comes too close to a black hole and is torn into a stream

  const tde = scene({
    name: "tde", second: "tdedisk", noteKey: "tdeNote",
    note: ["Artist's picture, not to scale: the real event took months.", "Künstlerische Darstellung, nicht maßstäblich: In Wirklichkeit dauerte das Monate.", "想像図(縮尺は正しくありません)。実際には何か月もかかりました。", "Художествено изображение, не в мащаб: в действителност отне месеци."],
    label: { name: ["AT2019qiz", "AT2019qiz", "AT2019qiz", "AT2019qiz"], ly: 215000000 },
    place: far(71.66, -10.23, 215e6), angle: [18, 24],
    make(root) {
      const plane = new THREE.Group();
      plane.rotation.x = -1.2;
      const hole = surface(ball(0.17), "gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);");
      const ring = glowRing(0.19);
      const inner = disc(0.22, 0.95, 0xfff0d0, 0xc22c10);
      plane.add(inner);
      // the light of the disc behind the hole, bent over and under it
      const arc = surface(new THREE.RingGeometry(0.19, 0.36, 128, 8), "float x = (length(vP.xy) - 0.19) / 0.17, ang = atan(vP.y, vP.x); float n = fbm(vec3(cos(ang + uTime * 0.9) * 4.0, sin(ang + uTime * 0.9) * 4.0, x * 5.0)); gl_FragColor = vec4(mix(vec3(1.0, 0.85, 0.6), vec3(0.8, 0.2, 0.05), x) * pow(max(1.0 - x, 0.0), 1.6) * (0.3 + 1.4 * n) * (0.25 + 0.75 * abs(sin(ang))) * uA * 1.3, 1.0);", {}, SHELL);
      const star = starSurface({ hot: 0xfff2c0, mid: 0xffa838, cool: 0xc04808, cells: 5, spots: 0.1 });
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
    make(root) {
      const system = new THREE.Group();
      const star = starSurface({ hot: 0xfff8e0, mid: 0xffcf60, cool: 0xe07818, cells: 7, spots: 0.1 });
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
         alpha = smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.82, 1.0, u)) * 0.75; sz = 0.018 + 0.028 * a.w;`,
        { uFrom: { value: tip }, uMid: { value: mid }, uTo: { value: star.position.clone() } });
      gas.material.vertexShader = "uniform vec3 uFrom, uMid, uTo;\n" + gas.material.vertexShader;
      // the gas that has gathered round the star
      const around = disc(0.56, 0.95, 0xffb050, 0x70180a);
      around.position.copy(star.position);
      around.rotation.x = -1.25;
      system.add(star, starLight, planet, gas, around);
      root.add(system);
      return (m, t, now) => {
        star.material.uniforms.uTime.value = now;
        set(around, "uShow", 0.5);
        body.rotation.x = Math.sin(now * 0.2) * 0.1;
        system.scale.setScalar(1 + 1.0 * m);
        system.position.set(-0.62 * 1.7 * m, 0.14 * 1.7 * m, -0.4 * m);
        system.rotation.y = 0.18 * Math.sin(now * 0.12);
      };
    },
  });

  // ---------------------------------------------------------------- 4. HD 189733 b: a deep blue world where glass may rain sideways

  const hd189 = scene({
    name: "hd189", second: "hd189rain", noteKey: "hd189Note",
    note: ["Artist's picture: the blue was measured, clouds and glass rain are a model.", "Künstlerische Darstellung: Das Blau ist gemessen, Wolken und Glasregen sind ein Modell.", "想像図。青色は測定されたもので、雲とガラスの雨はモデルです。", "Художествено изображение: синьото е измерено, облаците и стъкленият дъжд са модел."],
    label: { name: ["HD 189733 b", "HD 189733 b", "HD 189733 b", "HD 189733 b"], ly: 63 },
    place: far(300.18, 22.71, 64), angle: [15, 20],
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
      const STEPS = 5;
      const rain = points(Math.round(1700 * HALF) * STEPS, 41, (() => {
        let own = null;
        return (i, r) => {
          if (i % STEPS === 0) own = [r(), r() * 1.7 - 0.85, r(), r()];
          return { p: [0, 0, 0], c: "#d8ecff", s: 0.02, a: [own[0], own[1], own[2], (i % STEPS) + own[3] * 0.4] };
        };
      })(), `float y = a.y; float rad = 0.675 + a.z * 0.06; float cyl = sqrt(max(rad * rad - y * y * rad * rad, 0.0));
            float ph = a.x * 6.2832 + uTime * (0.55 + 0.5 * a.z) - a.w * 0.022;
            p = vec3(sin(ph) * cyl, y * rad - a.w * 0.004, cos(ph) * cyl);
            float glint = pow(max(0.0, sin(uTime * 4.0 + a.x * 90.0)), 8.0);
            col = col * (0.7 + 2.0 * glint); alpha = (1.0 - a.w / 5.5) * (0.4 + 0.6 * uA); sz = 0.011 + 0.008 * glint + 0.006 * uA;`);
      world.add(body, air, rain);
      world.rotation.z = -0.18;
      const sun = glow(0xffb060, 1.9, { rays: 0.8, power: 0.9 });
      sun.position.set(-1.35, 0.75, -1.2);
      root.add(world, sun);
      return (m, t, now) => {
        set(rain, "uA", m);
        world.scale.setScalar(1 + 1.15 * m);
        world.position.set(-0.35 * m, -0.25 * m, -0.9 * m);
        world.rotation.x = 0.12 + 0.05 * Math.sin(now * 0.2);
      };
    },
  });

  // ---------------------------------------------------------------- 5. the six-sided storm on the north pole of Saturn

  const hexagon = scene({
    name: "hexagon", second: "hexagontop", noteKey: "hexagonNote",
    note: ["Artist's picture after Cassini: the colours are enhanced.", "Künstlerische Darstellung nach Cassini: Die Farben sind verstärkt.", "カッシーニの観測にもとづく想像図。色は強調してあります。", "Художествено изображение по данни на Касини: цветовете са усилени."],
    label: { name: ["Saturn: the hexagon", "Saturn: das Sechseck", "土星の六角形", "Сатурн: шестоъгълникът"], where: ["at the north pole", "am Nordpol", "北極", "на северния полюс"] },
    place: saturnPlace, angle: [15, 20],
    make(root) {
      const globe = new THREE.Group();
      const body = surface(ball(0.62), `
        vec3 d = normalize(vP);
        float colat = acos(clamp(d.y, -1.0, 1.0));
        float lon = atan(d.z, d.x);
        float turned = lon - uTime * 0.09;
        float w = fbm(d * 7.0);
        float band = fbm(vec3(d.y * 16.0 + w * 1.2, 2.0, 3.0));
        vec3 col = mix(vec3(0.55, 0.38, 0.19), vec3(0.95, 0.82, 0.55), smoothstep(0.3, 0.7, band));
        // the hexagon: the edge of a regular six-sided figure round the pole
        float sector = mod(turned, 1.0471976) - 0.5235988;
        float edge = 0.5 * cos(0.5235988) / cos(sector);
        float wob = (fbm(vec3(cos(turned * 3.0), sin(turned * 3.0), colat * 9.0 - uTime * 0.12)) - 0.5) * 0.035;
        float off = colat + wob - edge;
        if (off < 0.0) {
          float r = colat / edge;
          float spin = lon - uTime * (0.12 + 0.5 * exp(-r * 4.0)) + r * 5.0;
          float sw = fbm(vec3(cos(spin) * (1.5 + r * 5.0), sin(spin) * (1.5 + r * 5.0), r * 8.0));
          col = mix(vec3(0.05, 0.2, 0.3), vec3(0.3, 0.55, 0.58), smoothstep(0.35, 0.68, sw));
          col = mix(col, vec3(0.72, 0.72, 0.55), smoothstep(0.55, 1.0, r) * 0.6 * sw);
          col = mix(col, vec3(0.02, 0.05, 0.12), 1.0 - smoothstep(0.02, 0.14, r));
          col += vec3(0.85, 0.9, 0.85) * exp(-pow((r - 0.14) * 22.0, 2.0)) * (0.4 + sw);
          float cell = smoothstep(0.76, 0.86, noise(vec3(cos(spin) * r * 14.0, sin(spin) * r * 14.0, 4.0)));
          col += vec3(0.9) * cell * 0.45;
        }
        float jet = exp(-pow(off * 34.0, 2.0));
        float flow = fbm(vec3(cos(lon - uTime * 0.35) * 14.0, sin(lon - uTime * 0.35) * 14.0, off * 70.0));
        col = mix(col, mix(vec3(0.5, 0.3, 0.14), vec3(1.0, 0.95, 0.75), smoothstep(0.35, 0.65, flow)), jet * 0.95);
        col += vec3(1.0, 0.85, 0.5) * exp(-pow((off - 0.05) * 40.0, 2.0)) * 0.18;
        vec3 n = normalize(vN), sun = normalize(vec3(-0.5, 0.35, 0.8));
        float lit = smoothstep(-0.15, 0.85, dot(n, sun));
        float mu = min(abs(dot(n, normalize(vV))), 1.0);
        gl_FragColor = vec4(col * (0.08 + 1.05 * lit) * (0.55 + 0.45 * mu) + vec3(0.5, 0.65, 0.85) * pow(1.0 - mu, 4.0) * lit * 0.6, 1.0);`);
      const rings = surface(new THREE.RingGeometry(0.76, 1.42, 180, 2), `
        float r = length(vP.xy), x = (r - 0.76) / 0.66;
        float fine = noise(vec3(r * 190.0, 3.0, 1.0)) * 0.5 + noise(vec3(r * 60.0, 7.0, 2.0)) * 0.5;
        float a = smoothstep(0.0, 0.08, x) * (1.0 - smoothstep(0.97, 1.0, x)) * (0.25 + 0.75 * smoothstep(0.2, 0.34, x));
        a *= 1.0 - 0.9 * (smoothstep(0.66, 0.675, x) - smoothstep(0.715, 0.73, x));
        gl_FragColor = vec4(mix(vec3(0.45, 0.36, 0.26), vec3(0.93, 0.84, 0.66), fine) * (0.55 + 0.5 * fine), a * (0.35 + 0.6 * fine));`, {}, { side: THREE.DoubleSide, transparent: true, depthWrite: false });
      rings.rotation.x = -Math.PI / 2;
      globe.add(body, rings);
      root.add(globe);
      return (m, t, now) => {
        globe.rotation.set(0.72 + 0.85 * m, 0.1 * Math.sin(now * 0.15) * (1 - m), -0.16 * (1 - m));
        globe.scale.setScalar(1 + 0.95 * m);
        globe.position.set(0, -0.08 * (1 - m), -0.7 * m);
        set(rings, "uA", m);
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
      const ring = surface(new THREE.TorusGeometry(0.72, 0.035, 20, 200), "float ang = atan(vP.y, vP.x); float n = fbm(vec3(cos(ang) * 6.0, sin(ang) * 6.0, vP.z * 30.0 + uTime * 0.1)); float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0); gl_FragColor = vec4(mix(vec3(0.5, 0.12, 0.08), vec3(1.0, 0.55, 0.3), n) * (0.25 + n) * mu * 1.2, 1.0);", {}, ADD);
      flat.add(ring);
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
      }, "p *= uA * (1.0 + 0.08 * sin(uTime * 0.7 + a.x * 20.0)); sz = 0.02 + 0.03 * a.y; alpha = 0.3 + 0.45 * a.z;");
      const shock = rim(1, 0x7ab8ff, 1);
      const heart = glow(0xbfe0ff, 0.45);
      const flash = glow(0xfff4e0, 3.8, { rays: 1 });
      root.add(flat, debris, shock, heart, flash);
      return (m, t, now) => {
        // first view: the ring and its pearls; second: the explosion of 1987 and what it sends out, over and over
        const loop = (now % 9) / 9;
        const boom = m > 0.5;
        const k = boom ? Math.pow(loop, 0.6) : 1;
        debris.material.uniforms.uA.value = boom ? 0.2 + 2.4 * k : 1.35;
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
    name: "etacar", second: "etacarblast", noteKey: "etacarNote",
    note: ["Artist's picture after Hubble: colours enhanced.", "Künstlerische Darstellung nach Hubble: Farben verstärkt.", "ハッブルの観測にもとづく想像図。色は強調してあります。", "Художествено изображение по Хъбъл: цветовете са усилени."],
    label: { name: ["Eta Carinae", "Eta Carinae", "りゅうこつ座η星", "Ета от Кил"], ly: 7500 },
    place: far(161.26, -59.68, 7500), angle: [15, 20],
    make(root) {
      const body = new THREE.Group();
      body.rotation.set(0.35, 0, 0.75);
      const lumps = "float k = 1.0 + 0.22 * (fbm(position * 7.0) - 0.5) + 0.09 * (noise(position * 24.0) - 0.5); p *= k;";
      const lobes = [1, -1].map((s) => {
        const lobe = surface(ball(0.48), `
          vec3 d = normalize(vP);
          float n = fbm(d * 5.0 + uB * 3.0), f = fbm(d * 17.0 + uB);
          float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0);
          vec3 col = mix(vec3(0.2, 0.06, 0.05), vec3(0.85, 0.5, 0.3), smoothstep(0.32, 0.62, n));
          col = mix(col, vec3(1.0, 0.92, 0.8), smoothstep(0.58, 0.78, f) * 0.8);
          float vein = 1.0 - abs(noise(d * 13.0 + n * 3.0) - 0.5) * 2.0;
          col *= 0.55 + 0.45 * smoothstep(0.55, 0.95, 1.0 - pow(vein, 6.0) * 0.6);
          float cap = smoothstep(0.55, 0.95, d.y * uSide);
          col = mix(col, vec3(0.55, 0.7, 1.0) * (0.4 + f), cap * 0.45);
          gl_FragColor = vec4(col * (0.45 + 0.75 * mu) + vec3(1.0, 0.55, 0.3) * pow(1.0 - mu, 3.0) * 0.5, 0.93);`, { uSide: { value: s } }, { transparent: true }, lumps);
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
      body.add(skirt);
      root.add(body, star, flash);
      return (m, t, now) => {
        const loop = (now % 10) / 10;
        const k = m > 0.5 ? Math.max(0.06, Math.pow(smooth(loop, 0.04, 0.8), 0.6)) : 1;
        for (const lobe of lobes) {
          lobe.scale.set(0.86 * k, 1.18 * k, 0.86 * k);
          lobe.position.y = lobe.userData.side * 0.5 * k;
          set(lobe, "uB", lobe.userData.side);
        }
        set(skirt, "uA", k);
        set(skirt, "uB", 1);
        set(flash, "uPower", m > 0.5 ? Math.exp(-loop * 9) * 1.5 : 0);
        set(star, "uPower", 0.8 + 0.15 * Math.sin(now * 3.1));
        body.rotation.y = now * 0.12;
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
    make(root) {
      const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r());
      const cloud = (n, seed, colors, spread, sz) => points(Math.round(n * HALF), seed, (i, r) => ({ p: [gauss(r) * spread, gauss(r) * spread, gauss(r) * spread], c: colors[i % colors.length], s: sz }), "sz = scale * (0.6 + a.x); alpha = uA * (0.12 + 0.22 * a.y);");
      const sides = [-1, 1].map((s, i) => {
        const big = s < 0 ? 1.25 : 0.85;
        const dark = cloud(2600, 71 + i, ["#2a5cff", "#3c82ff", "#2040d0"], 0.14 * big, 0.11);
        // the gas of the small cluster takes the shape of a bullet with a bow in front
        const gas = points(Math.round(6000 * HALF), 75 + i, (k, r) => {
          const x = gauss(r), y = gauss(r), z = gauss(r);
          return { p: [x * 0.09 * big, y * 0.12 * big, z * 0.09 * big], c: k % 3 === 0 ? "#ff9a7a" : k % 3 === 1 ? "#ff3c78" : "#d83cb0", s: 0.05, a: [r(), r(), r(), 0] };
        }, "float bow = uB * uC; p.x -= uC * bow * p.y * p.y * 14.0; p.x += uC * uB * (a.z - 0.75) * 0.14 * step(0.5, a.z); sz = 0.025 + 0.05 * a.x; alpha = uA * (0.07 + 0.16 * a.y);");
        const galaxies = points(i ? 45 : 80, 79 + i, (k, r) => ({ p: [gauss(r) * 0.13 * big, gauss(r) * 0.13 * big, gauss(r) * 0.13 * big], c: k % 4 === 0 ? "#cfe0ff" : "#ffe2a8", s: 0.035 + r() * 0.04 }), "sz = scale * 1.3; alpha = 1.0;");
        root.add(dark, gas, galaxies);
        return { s, dark, gas, galaxies };
      });
      const shock = glow(0xff7ab0, 1.4);
      root.add(shock);
      return (m, t, now) => {
        const loop = m > 0.5 ? 1 : (Math.max(0, t) % 14) / 11;
        const u = Math.min(1, loop);
        const hit = smooth(u, 0.32, 0.55);
        for (const c of sides) {
          // where the galaxies (and the dark matter) are: from their own side straight through to the other
          const go = -1.15 + 1.85 * smooth(u, 0, 1) * 1.0;
          const x = -c.s * go * (c.s < 0 ? 0.85 : 1);
          const slow = THREE.MathUtils.lerp(x, -c.s * 0.2 * (c.s < 0 ? 0.7 : 1.25), hit);
          c.dark.position.x = c.galaxies.position.x = x;
          c.gas.position.x = u < 0.32 ? x : slow;
          set(c.dark, "uA", THREE.MathUtils.lerp(0.35, 1, Math.max(m, smooth(u, 0.6, 0.9))));
          set(c.gas, "uA", 1);
          set(c.gas, "uB", hit);
          c.gas.material.uniforms.uC.value = -c.s;
        }
        set(shock, "uPower", (1 - m) * Math.exp(-Math.pow((u - 0.45) * 9, 2)) * 0.5);
        root.rotation.y = 0.25 * Math.sin(now * 0.15);
        root.scale.setScalar(1 + 0.12 * m);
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
    make(root) {
      const galaxy = points(Math.round(30000 * HALF), 83, (i, r) => {
        const bulge = i % 6 === 0;
        const d = bulge ? Math.pow(r(), 2) * 0.22 : 0.08 + Math.pow(r(), 0.8) * 1.05;
        const arm = bulge ? r() * 6.283 : (i % 4) * 1.5708 + Math.log(d + 0.12) * 2.6 + (r() - 0.5) * (r() < 0.75 ? 0.55 : 3.1);
        const c = bulge ? (r() < 0.5 ? "#ffd9a0" : "#fff0d0") : r() < 0.07 ? "#ff7a9a" : d < 0.4 ? "#ffe0b8" : r() < 0.55 ? "#9ac0ff" : "#dce8ff";
        return { p: [Math.cos(arm) * d, (r() - 0.5) * (bulge ? 0.13 : 0.035), Math.sin(arm) * d], c, s: 0.014 };
      }, "float ang = uTime * 0.05; p = vec3(p.x * cos(ang) - p.z * sin(ang), p.y, p.x * sin(ang) + p.z * cos(ang)); sz = 0.008 + 0.022 * a.x * a.x; alpha = 0.3 + 0.55 * a.y;");
      const bubbles = [1, -1].map((s) => {
        const b = surface(ball(0.47), `
          vec3 d = normalize(vP);
          float n = fbm(d * 3.5 + vec3(0.0, -uTime * 0.18 * uSide, uSide * 4.0));
          float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0);
          float edge = pow(1.0 - mu, 1.3) * smoothstep(0.0, 0.25, mu);
          float ring = pow(max(0.0, sin(length(vP - vec3(0.0, -0.47 * uSide, 0.0)) * 18.0 - uTime * 5.0)), 4.0) * uA;
          vec3 col = mix(vec3(0.35, 0.08, 0.85), vec3(1.0, 0.3, 0.85), n);
          gl_FragColor = vec4(col * (edge * 1.5 + 0.16 + pow(n, 3.0) * 0.9 + ring * 0.7) * 0.85, 1.0);`, { uSide: { value: s } }, ADD, "p *= 1.0 + 0.1 * (fbm(position * 5.0) - 0.5);");
        b.userData.side = s;
        root.add(b);
        return b;
      });
      const core = glow(0xfff0d0, 0.8, { rays: 0.5 });
      const sun = glow(0x5be3a0, 0.16);
      root.add(galaxy, core, sun);
      return (m, t, now) => {
        const loop = (now % 7) / 7;
        const k = m > 0.5 ? 0.12 + 0.88 * Math.pow(smooth(loop, 0, 0.75), 0.55) : 1;
        for (const b of bubbles) {
          b.scale.set(0.9 * k, 1.28 * k, 0.9 * k);
          b.position.y = b.userData.side * 0.6 * k;
          set(b, "uA", m);
        }
        const ang = now * 0.05 + 1.9;
        sun.position.set(Math.cos(ang) * 0.62, 0, Math.sin(ang) * 0.62);
        set(core, "uPower", 0.9 + (m > 0.5 ? Math.exp(-loop * 8) : 0));
        root.rotation.set(0.2, 0, -0.08);
      };
    },
  });

  // ---------------------------------------------------------------- 10. a magnetar: the strongest magnets known, and the flash of 2004

  const magnetar = scene({
    name: "magnetar", second: "magnetarflash", noteKey: "magnetarNote",
    note: ["Artist's picture: a real neutron star is only about 20 km across.", "Künstlerische Darstellung: Ein echter Neutronenstern ist nur etwa 20 km groß.", "想像図。実際の中性子星の直径は約20 kmしかありません。", "Художествено изображение: истинската неутронна звезда е широка само около 20 км."],
    label: { name: ["Magnetar SGR 1806-20", "Magnetar SGR 1806-20", "マグネター SGR 1806-20", "Магнетар SGR 1806-20"], ly: 45000 },
    place: far(272.16, -20.41, 45000), angle: [15, 20],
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
      for (let shell = 0; shell < 3; shell++) {
        const reach = [0.45, 0.72, 1.05][shell], n = [7, 9, 8][shell];
        for (let i = 0; i < n; i++) {
          const phi = (i / n) * Math.PI * 2 + shell * 0.4 + (random() - 0.5) * 0.3;
          const list = [];
          const from = Math.asin(Math.sqrt(0.19 / reach));
          for (let k = 0; k <= 48; k++) {
            const th = from + (Math.PI - 2 * from) * (k / 48);
            const r = reach * Math.sin(th) ** 2;
            const twist = phi + (k / 48 - 0.5) * 1.1;
            list.push(new THREE.Vector3(r * Math.sin(th) * Math.cos(twist), r * Math.cos(th), r * Math.sin(th) * Math.sin(twist)));
          }
          const line = surface(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list), 120, 0.0045 - shell * 0.0007, 6), "float run = pow(0.5 + 0.5 * sin(vUv.x * 30.0 - uTime * 7.0 + uSeed), 6.0); vec3 col = mix(vec3(0.3, 0.35, 1.0), vec3(0.9, 0.45, 1.0), uShell); gl_FragColor = vec4(col * (0.3 + run * 1.3 + uA * 1.5) * (1.0 - uShell * 0.45), 1.0);", { uSeed: { value: random() * 6 }, uShell: { value: shell / 2 } }, ADD);
          field.add(line);
        }
      }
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
      root.add(halo, star, sparks, wave, flash);
      return (m, t, now) => {
        const every = m > 0.5 ? 4.5 : 11;
        const since = Math.max(0, t + every - 3.5) % every;
        const burst = t > 2 ? Math.exp(-since * 2.4) : 0;
        set(body, "uA", burst);
        for (const o of star.children) if (o !== body && o !== field) set(o, "uA", burst);
        for (const line of field.children) set(line, "uA", burst);
        set(flash, "uPower", Math.exp(-since * 7) * (t > 2 ? 1.5 : 0));
        wave.scale.setScalar(0.22 + since * 0.9);
        set(wave, "uStrength", t > 2 ? Math.max(0, 1 - since / 1.4) : 0);
        set(sparks, "uA", 0.22 + Math.pow(since, 0.6) * 0.75);
        set(sparks, "uB", t > 2 ? Math.max(0, 1 - since / 2.6) : 0);
        star.rotation.set(0.25, 0, 0.35);
        body.rotation.y = now * 2.2;
        field.rotation.y = now * 0.45;
        field.scale.setScalar(1 + burst * 0.18);
      };
    },
  });

  const all = { kilonova, tde, wasp12, hd189, hexagon, sn1987a, etacar, bullet, fermi, magnetar };
  // the parts of the pictures, for the ten more in scenes20.js (not a picture itself: kept out of the list)
  Object.defineProperty(all, "kit", { value: { pick, points, surface, ball, glow, rim, disc, set, scene, far, SHELL, ADD, HALF, DEG, smooth, clamp } });
  return all;
}

// the second view of each picture: its name in the data of a discovery, and the picture it belongs to
export const SCENE_VIEWS = { kilonovagold: "kilonova", tdedisk: "tde", wasp12close: "wasp12", hd189rain: "hd189", hexagontop: "hexagon", sn1987aflash: "sn1987a", etacarblast: "etacar", bulletmap: "bullet", fermiburst: "fermi", magnetarflash: "magnetar" };
