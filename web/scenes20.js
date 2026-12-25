// The 3D pictures of ten more discoveries (the Einstein Cross, the oldest light, the cosmic web, the Cartwheel galaxy, Kepler-16b,
// 55 Cancri e, Jupiter's aurora, the solar storm of 1859, the Webb telescope, Voyager's golden record). Built from the same parts as
// scenes10.js. All are artist's pictures; Jupiter and the Earth wear the real maps of the project.

export function makeMoreScenes({ THREE, kit, starSurface, mulberry, isMobile, loadMap, bodyPlace, outPlace }) {
  const { pick, points, surface, ball, glow, rim, set, scene, far, SHELL, ADD, HALF, DEG, smooth, clamp } = kit;
  const TAU = Math.PI * 2;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const lerp = THREE.MathUtils.lerp;
  const cycle = (t, length) => (Math.max(0, t) % length) / length;
  // a random direction, evenly over the ball
  const onBall = (r) => {
    const z = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - z * z);
    return [Math.cos(a) * s, Math.sin(a) * s, z];
  };
  const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r() * 0.999)) * Math.cos(TAU * r());
  const MU = "float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0);";
  // a thin glowing line along points
  function line(path, color, opacity = 1) {
    const mesh = new THREE.Line(new THREE.BufferGeometry().setFromPoints(path), new THREE.LineBasicMaterial({ color, opacity, ...ADD }));
    mesh.frustumCulled = false;
    return mesh;
  }
  // a planet with its real map, lit from one side: the night side stays faintly visible
  function planet(radius, file, sun = [1, 0.25, 0.7], night = 0.08) {
    const map = loadMap(file);
    const mesh = new THREE.Mesh(
      ball(radius),
      new THREE.ShaderMaterial({
        uniforms: { uMap: { value: map }, uSun: { value: V(...sun).normalize() }, uNight: { value: night } },
        vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main() { vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform sampler2D uMap; uniform vec3 uSun; uniform float uNight; varying vec2 vUv; varying vec3 vN, vV;
          void main() {
            vec3 n = normalize(vN);
            float day = smoothstep(-0.25, 0.65, dot(n, uSun));
            float mu = clamp(dot(n, normalize(vV)), 0.0, 1.0);
            vec3 c = texture2D(uMap, vUv).rgb;
            gl_FragColor = vec4(c * (uNight + day * 0.92) * (0.3 + 0.7 * sqrt(mu)), 1.0);
          }`,
      })
    );
    return mesh;
  }

  // ---------------------------------------------------------------- 1. the Einstein Cross: one quasar, seen four times

  const einstein = scene({
    name: "einstein", second: "einsteinside", noteKey: "einsteinNote",
    note: ["Artist's picture, not to scale: the path of the light is strongly exaggerated.", "Künstlerische Darstellung, nicht maßstäblich: Der Weg des Lichts ist stark übertrieben.", "想像図(縮尺は正しくありません)。光の曲がりは大きく誇張しています。", "Художествено изображение, не в мащаб: пътят на светлината е силно преувеличен."],
    label: { name: ["Einstein Cross", "Einstein-Kreuz", "アインシュタインの十字架", "Кръстът на Айнщайн"], ly: 8e9 },
    legend: [["#9fd0ff", "one quasar, far behind", "ein Quasar, weit dahinter", "奥にある1つのクエーサー", "един квазар, далеч отзад"], ["#ffd9a0", "a galaxy in front bends its light", "eine Galaxie davor biegt sein Licht", "手前の銀河が光を曲げる", "галактика отпред огъва светлината"]],
    place: far(340.13, 3.36, 8e9), angle: [17, 21],
    make(root) {
      const lens = new THREE.Group();
      lens.add(points(Math.round(9000 * HALF), 41, (i, r) => {
        const d = Math.abs(gauss(r)) * 0.17, a = r() * TAU + d * 9 * (i % 2 ? 1 : 0.9);
        return { p: [Math.cos(a) * d * 1.5, Math.sin(a) * d * 0.75, gauss(r) * 0.04], c: d < 0.1 ? "#fff0c8" : d < 0.25 ? "#ffc888" : "#b88a78", s: 0.016 };
      }, "alpha = 0.55;"));
      lens.add(glow(0xffcf90, 0.75, { power: 0.75 }));
      lens.rotation.z = 0.7;
      const spots = [[0.04, 0.6], [-0.05, -0.58], [0.5, -0.04], [-0.48, 0.1]];
      const images = spots.map(([x, y], i) => {
        const g = glow(0x9fd0ff, 0.62, { rays: 0.8, power: 1.1 });
        g.position.set(x, y, 0.1);
        root.add(g);
        return g;
      });
      // the faint arcs the images are stretched into
      const arcs = surface(new THREE.RingGeometry(0.46, 0.66, 160, 6), `float r = length(vP.xy), a = atan(vP.y, vP.x);
        float near = pow(abs(cos(a * 2.0 - 0.15)), 6.0); float x = (r - 0.555) / 0.05;
        gl_FragColor = vec4(vec3(0.5, 0.7, 1.0) * exp(-x * x) * (0.08 + 0.55 * near) * (0.8 + 0.2 * noise(vec3(a * 9.0, r * 30.0, uTime * 0.6))) * uA, 1.0);`, {}, SHELL);
      root.add(lens, arcs);
      // the second view: the quasar far behind, and its light on four bent ways to us
      const quasar = glow(0xbfe0ff, 1.1, { rays: 0.9 });
      quasar.position.set(0, 0, -2.1);
      const ways = points(Math.round(5000 * HALF), 43, (i, r) => ({ p: [0, 0, 0], c: i % 3 ? "#9fd0ff" : "#e8f4ff", s: 0.03, a: [r(), i % 4, r(), r()] }),
        `float u = fract(a.x + uTime * 0.12); float k = a.y; float ang = k < 0.5 ? 1.57 : k < 1.5 ? -1.57 : k < 2.5 ? 0.0 : 3.14159;
         float z = mix(-2.1, 2.1, u); float bulge = (1.0 - (z * z) / 4.41) * 0.62;
         p = vec3(cos(ang) * bulge + (a.z - 0.5) * 0.035, sin(ang) * bulge + (a.w - 0.5) * 0.035, z);
         alpha = uA * smoothstep(0.0, 0.06, u) * smoothstep(1.0, 0.94, u);`);
      const paths = [1.57, -1.57, 0, 3.14159].map((ang) => {
        const path = Array.from({ length: 60 }, (_, i) => {
          const z = -2.1 + (4.2 * i) / 59, b = (1 - (z * z) / 4.41) * 0.62;
          return V(Math.cos(ang) * b, Math.sin(ang) * b, z);
        });
        const l = line(path, 0x5a86c8, 0);
        root.add(l);
        return l;
      });
      const us = glow(0x66ffaa, 0.45);
      us.position.set(0, 0, 2.1);
      root.add(quasar, ways, us);
      return (m, t, now) => {
        const open = smooth(t, 0.3, 4);
        images.forEach((g, i) => {
          set(g, "uPower", (1 - m * 0.8) * open * (0.85 + 0.3 * Math.sin(now * (0.7 + i * 0.23) + i * 2)));
          g.position.set(spots[i][0] * open, spots[i][1] * open, 0.1);
        });
        set(arcs, "uA", (1 - m) * open);
        set(quasar, "uPower", m + (1 - m) * (1 - open));
        set(ways, "uA", m);
        set(us, "uPower", m * 0.9);
        paths.forEach((l) => (l.material.opacity = 0.5 * m));
        // from the side on a narrow screen: the quasar at the top, we at the bottom
        root.rotation.set(lerp(0, 1.3, m), lerp(0.12 * Math.sin(now * 0.25), 0, m), 0);
        lens.rotation.x = lerp(0, -1.0, m);
        root.scale.setScalar(lerp(1, 0.56, m));
      };
    },
  });

  // ---------------------------------------------------------------- 2. the oldest light: the whole sky as it was 380,000 years after the start

  const cmb = scene({
    name: "cmb", second: "cmbseeds", noteKey: "cmbNote",
    note: ["The colours show tiny differences in temperature. The pattern here is drawn, not the measured map.", "Die Farben zeigen winzige Temperaturunterschiede. Das Muster hier ist gezeichnet, nicht die gemessene Karte.", "色はごくわずかな温度の違いを表します。この模様は描いたもので、観測地図そのものではありません。", "Цветовете показват дребни разлики в температурата. Шарката тук е нарисувана, не е измерената карта."],
    label: { name: ["The oldest light", "Das älteste Licht", "最も古い光", "Най-старата светлина"], ly: 13.8e9 },
    legend: [["#ff9a3c", "a tiny bit warmer: more matter", "ein wenig wärmer: mehr Materie", "わずかに高温:物質が多い", "съвсем малко по-топло: повече вещество"], ["#3c7cff", "a tiny bit cooler", "ein wenig kühler", "わずかに低温", "съвсем малко по-хладно"]],
    place: far(30, 45, 13.8e9), angle: [16, 22],
    make(root) {
      const sky = surface(ball(1), `vec3 q = normalize(vP);
        float n = fbm(q * 5.0 + 3.0) * 0.55 + noise(q * 17.0) * 0.3 + noise(q * 41.0) * 0.15;
        float k = clamp((n - 0.5) * 3.2 + 0.5, 0.0, 1.0); ${MU}
        vec3 c = k < 0.25 ? mix(vec3(0.02, 0.05, 0.3), vec3(0.08, 0.35, 0.9), k * 4.0) : k < 0.5 ? mix(vec3(0.08, 0.35, 0.9), vec3(0.35, 0.8, 0.75), (k - 0.25) * 4.0)
             : k < 0.75 ? mix(vec3(0.35, 0.8, 0.75), vec3(1.0, 0.75, 0.2), (k - 0.5) * 4.0) : mix(vec3(1.0, 0.75, 0.2), vec3(0.75, 0.1, 0.03), (k - 0.75) * 4.0);
        gl_FragColor = vec4(c * (0.35 + 0.75 * sqrt(mu)) * uA, 1.0);`, {}, { transparent: false });
      const halo = rim(1.04, 0xff9a50, 0.6);
      // the warmer places, where matter gathers and galaxies will grow
      const seeds = points(Math.round(16000 * HALF), 47, (i, r) => {
        const d = onBall(r);
        return { p: d, c: r() < 0.55 ? "#ffd9a0" : r() < 0.5 ? "#9fc4ff" : "#ffffff", s: 0.02, a: [r(), r(), r(), r()] };
      }, `vec3 knot = normalize(floor(p * 4.0) + 0.5 + 0.6 * sin(floor(p.zxy * 4.0) * 7.0));
          float g = uA; vec3 to = knot * (0.55 + 0.5 * fract(sin(dot(floor(p * 4.0), vec3(12.9, 78.2, 37.7))) * 43758.5));
          p = mix(p, to + (p - knot) * 0.46 * a.x * a.x + (vec3(a.y, a.z, a.w) - 0.5) * 0.08, g);
          alpha = g * (0.35 + 0.65 * a.y) * (0.8 + 0.2 * sin(uTime * 2.0 + a.z * 40.0)); sz = 0.014 + 0.03 * a.w * a.w * a.w;`);
      const us = glow(0x66ffaa, 0.3);
      root.add(sky, halo, seeds, us);
      return (m, t, now) => {
        const shown = 1 - smooth(m, 0, 0.6);
        sky.visible = shown > 0.01;
        set(sky, "uA", shown);
        set(halo, "uStrength", 0.6 * shown);
        set(seeds, "uA", smooth(m, 0.15, 1));
        set(us, "uPower", m * 0.8);
        root.rotation.set(0.2, now * 0.12, 0.05);
      };
    },
  });

  // ---------------------------------------------------------------- 3. the cosmic web: galaxies along threads, empty rooms between

  const web = scene({
    name: "cosmicweb", second: "cosmicwebdark", noteKey: "cosmicwebNote",
    note: ["A model picture, not a map of real galaxies.", "Ein Modellbild, keine Karte wirklicher Galaxien.", "これはモデル図で、実際の銀河の地図ではありません。", "Моделно изображение, не е карта на истински галактики."],
    label: { name: ["Cosmic web", "Kosmisches Netz", "宇宙の大規模構造", "Космическата мрежа"], where: ["its largest pattern", "sein größtes Muster", "最大の構造", "най-голямата шарка"] },
    legend: [["#ffd9a0", "galaxies", "Galaxien", "銀河", "галактики"], ["#8a6cff", "dark matter, the hidden scaffold", "Dunkle Materie, das unsichtbare Gerüst", "暗黒物質:見えない骨組み", "тъмна материя, скритото скеле"]],
    place: far(195, 28, 3e8), angle: [18, 23],
    make(root) {
      const r = mulberry(53);
      const nodes = [];
      while (nodes.length < 24) {
        const p = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
        if (p.length() < 1.05 && nodes.every((q) => q.distanceTo(p) > 0.46)) nodes.push(p);
      }
      const threads = [];
      nodes.forEach((a, i) => nodes.map((b, j) => [a.distanceTo(b), j]).sort((x, y) => x[0] - y[0]).slice(1, 4).forEach(([, j]) => {
        if (!threads.some(([x, y]) => (x === j && y === i) || (x === i && y === j))) threads.push([i, j]);
      }));
      const bend = threads.map(() => V(gauss(r), gauss(r), gauss(r)).multiplyScalar(0.055));
      const along = (count, seed, spread, colors, size, move) => points(count, seed, (i, rn) => {
        const k = Math.floor(rn() * threads.length), [a, b] = threads[k];
        let u = rn();
        if (rn() < 0.45) u = u < 0.5 ? u * u * u * 4 : 1 - (1 - u) ** 3 * 4; // crowded towards the knots
        const p = nodes[a].clone().lerp(nodes[b], u).addScaledVector(bend[k], Math.sin(u * Math.PI));
        const w = spread * (1 + 1.5 * Math.pow(Math.abs(u - 0.5) * 2, 4));
        return { p: [p.x + gauss(rn) * w, p.y + gauss(rn) * w, p.z + gauss(rn) * w], c: colors[Math.floor(rn() * colors.length)], s: size * (0.6 + rn() * rn() * 2) };
      }, move);
      const matter = along(Math.round(15000 * HALF), 59, 0.02, ["#5a3cff", "#8a6cff", "#3a50c8"], 0.028, "alpha = uA * (0.2 + 0.22 * a.y);");
      const galaxies = along(Math.round(5000 * HALF), 61, 0.009, ["#ffd9a0", "#fff4e0", "#a8c8ff", "#ffb070"], 0.016,
        "float tw = pow(max(0.0, sin(uTime * 1.7 + a.z * 70.0)), 20.0); alpha = uA * (0.55 + 0.45 * a.y + tw); sz *= 1.0 + tw;");
      const knots = nodes.map((p, i) => {
        const g = glow(i % 3 ? 0xffc080 : 0xfff0d8, 0.18 + 0.2 * r(), { power: 0.6 });
        g.position.copy(p);
        root.add(g);
        return g;
      });
      root.add(matter, galaxies);
      return (m, t, now) => {
        const on = smooth(t, 0, 2.5);
        set(matter, "uA", lerp(0.45, 1.6, m) * on);
        set(galaxies, "uA", lerp(1, 0.08, m) * on);
        knots.forEach((g) => set(g, "uPower", lerp(0.55, 0.12, m) * on));
        root.rotation.set(0.3, now * 0.09, 0);
        root.scale.setScalar(lerp(0.85, 1.08, smooth(t, 0, 14)));
      };
    },
  });

  // ---------------------------------------------------------------- 4. the Cartwheel: a small galaxy shot through a big one, and a ring ran out

  const cartwheel = scene({
    name: "cartwheel", second: "cartwheelhit", noteKey: "cartwheelNote",
    note: ["Artist's picture, very much faster than real: the ring needed hundreds of millions of years.", "Künstlerische Darstellung, stark beschleunigt: Der Ring brauchte Hunderte Millionen Jahre.", "想像図(大幅に早回し)。輪が広がるには何億年もかかりました。", "Художествено изображение, силно ускорено: пръстенът е отнел стотици милиони години."],
    label: { name: ["Cartwheel Galaxy", "Wagenrad-Galaxie", "車輪銀河", "Галактиката Колело"], ly: 5e8 },
    legend: [["#7fb4ff", "outer ring: young stars", "äußerer Ring: junge Sterne", "外側の輪:若い星", "външен пръстен: млади звезди"], ["#ffc070", "centre and inner ring: older stars", "Mitte und innerer Ring: ältere Sterne", "中心と内側の輪:古い星", "център и вътрешен пръстен: стари звезди"]],
    place: far(9.42, -33.72, 5e8), angle: [17, 22],
    make(root) {
      const plane = new THREE.Group();
      plane.rotation.set(-0.75, 0.25, 0.3);
      // uA: how far the ring has run out (1 = today), uB: brightness. kind (a.w): 0 outer ring, 1 spokes, 2 inner ring, 3 the disc
      const stars = points(Math.round(30000 * HALF), 67, (i, r) => {
        const kind = i % 10 < 4 ? 0 : i % 10 < 6 ? 1 : i % 10 < 7 ? 2 : 3;
        const colour = kind === 0 ? (r() < 0.12 ? "#ff7090" : r() < 0.6 ? "#7fb4ff" : "#d8ecff") : kind === 1 ? (r() < 0.6 ? "#c8603a" : "#e8a070") : kind === 2 ? "#ffc070" : "#8a7a9a";
        return { p: [0, 0, 0], c: colour, s: 0.02, a: [r(), r() * TAU, r(), kind] };
      }, `float ang = a.y + uTime * 0.03; float rad; float z = (a.z - 0.5) * 0.05;
         float front = uA;
         if (a.w < 0.5) { float g = (a.x - 0.5); g = g * abs(g) * 0.5; float clump = sin(ang * 23.0) * sin(ang * 11.0 + 2.0);
           rad = front * (1.0 + g * (1.0 + clump)); sz = 0.016 + 0.035 * pow(a.z, 6.0) + 0.012 * max(0.0, clump); alpha = 0.75; }
         else if (a.w < 1.5) { float spoke = floor(a.y / 6.28318 * 13.0) + 0.5; ang = spoke / 13.0 * 6.28318 + uTime * 0.03 + (a.z - 0.5) * 0.09 + a.x * 0.45;
           rad = front * mix(0.3, 0.97, a.x); alpha = 0.4; sz = 0.024; }
         else if (a.w < 2.5) { rad = front * 0.27 + (a.x - 0.5) * 0.06; alpha = 0.75; }
         else { rad = front * sqrt(a.x) * 0.95; alpha = 0.22; sz = 0.018; }
         p = vec3(cos(ang) * rad, sin(ang) * rad, z);
         alpha *= uB;`);
      const core = glow(0xffd090, 0.8, { power: 0.8 });
      const bulge = points(Math.round(2500 * HALF), 71, (i, r) => ({ p: [gauss(r) * 0.06, gauss(r) * 0.06, gauss(r) * 0.03], c: "#ffe0b0", s: 0.02 }), "alpha = uA * 0.6;");
      const shot = new THREE.Group();
      shot.add(glow(0xa8ccff, 0.55, { rays: 0.3 }), points(Math.round(1800 * HALF), 73, (i, r) => ({ p: [gauss(r) * 0.075, gauss(r) * 0.075, gauss(r) * 0.05], c: r() < 0.5 ? "#bcd8ff" : "#ffffff", s: 0.022 }), "alpha = 0.7;"));
      const flash = glow(0xfff0d8, 2.4);
      plane.add(stars, bulge, core, shot, flash);
      // the two small neighbours that stand beside it in the pictures
      const friends = [[1.45, 0.55, 0.11, 0x9ac4ff], [1.55, -0.1, 0.13, 0xffc890]].map(([x, y, s, c]) => {
        const g = glow(c, s * 4);
        g.position.set(x, y, 0);
        plane.add(g);
        return g;
      });
      root.add(plane);
      return (m, t, now) => {
        const u = cycle(t, 14), hit = 0.22;
        const run = u < hit ? 0 : Math.min(1, (u - hit) / 0.6);
        // the story: before the hit a full disc; then the ring runs out
        const front = lerp(1, u < hit ? 0.5 : lerp(0.14, 1.05, Math.pow(run, 0.7)), m);
        set(stars, "uA", front);
        set(stars, "uB", lerp(1, u > 0.94 ? (1 - u) / 0.06 : smooth(u, 0, 0.04), m));
        set(bulge, "uA", 1);
        // the intruder: falls through the middle, and today has flown off
        const fall = lerp(1, (u - hit) / 0.4, m);
        shot.position.set(lerp(1.5, 0.1 + fall * 0.5, m), lerp(-0.55, fall * -0.25, m), lerp(0, fall * -1.3, m));
        shot.visible = m > 0.5 ? fall < 1.2 : false;
        set(flash, "uPower", m * Math.exp(-Math.pow((u - hit) * 16, 2)) * 1.3);
        plane.rotation.z = 0.3 + now * 0.02;
      };
    },
  });

  // ---------------------------------------------------------------- 5. Kepler-16b: a planet with two suns

  const kepler16 = scene({
    name: "kepler16", second: "kepler16sunset", noteKey: "kepler16Note",
    note: ["Artist's picture: sizes, distances and speeds are not to scale.", "Künstlerische Darstellung: Größen, Abstände und Tempo sind nicht maßstäblich.", "想像図:大きさ、距離、速さは正しくありません。", "Художествено изображение: размерите, разстоянията и скоростите не са в мащаб."],
    label: { name: ["Kepler-16 b", "Kepler-16 b", "ケプラー16b", "Kepler-16 b"], ly: 245 },
    place: far(289.07, 51.76, 245), angle: [19, 23],
    make(root) {
      const system = new THREE.Group();
      system.rotation.x = 0.42;
      const orange = starSurface({ hot: 0xffe0a0, mid: 0xff9a30, cool: 0xb04008, cells: 5, spots: 0.2 });
      const red = starSurface({ hot: 0xffa070, mid: 0xe8401c, cool: 0x70100a, cells: 6, spots: 0.15 });
      orange.scale.setScalar(0.2);
      red.scale.setScalar(0.12);
      orange.add(glow(0xffa840, 4.2, { rays: 0.35 }));
      red.add(glow(0xff5030, 4.2, { rays: 0.3 }));
      const world = new THREE.Group();
      const body = surface(ball(0.13), `vec3 q = normalize(vP); float band = sin(q.y * 14.0 + fbm(q * 4.0) * 3.0) * 0.5 + 0.5; ${MU}
        vec3 sun = normalize((viewMatrix * vec4(-uFrom, 0.0)).xyz); float day = smoothstep(-0.2, 0.5, dot(normalize(vN), sun));
        vec3 c = mix(vec3(0.3, 0.16, 0.12), vec3(0.95, 0.72, 0.48), band);
        gl_FragColor = vec4(c * (0.1 + 1.1 * day) * (0.5 + 0.5 * mu), 1.0);`, { uFrom: { value: V(1, 0, 0) } });
      world.add(body, rim(0.139, 0xffd0a0, 0.45));
      const track = (rad) => line(Array.from({ length: 129 }, (_, i) => V(Math.cos((i / 128) * TAU) * rad, 0, Math.sin((i / 128) * TAU) * rad)), 0x8a7ac0, 0.55);
      system.add(orange, red, world, track(0.95));
      // the second view: above the clouds of the planet, both suns sinking
      const view = new THREE.Group();
      const deck = surface(ball(3), `vec3 q = normalize(vP); ${MU}
        float n = fbm(vec3(q.x * 9.0 + uTime * 0.02, q.y * 34.0, q.z * 9.0));
        vec3 c = mix(vec3(0.07, 0.035, 0.07), vec3(0.6, 0.3, 0.18), n * n * 1.3);
        float glowing = exp(-pow((q.x) * 2.2, 2.0)) * smoothstep(0.75, 1.0, q.y);
        gl_FragColor = vec4(c * (0.45 + 0.9 * glowing) * uA + vec3(1.0, 0.45, 0.2) * pow(1.0 - mu, 5.0) * 0.8 * uA, 1.0);`, {}, { transparent: false });
      deck.position.set(0, -3.05, -0.3); // high enough to hide the field of the Kepler stars below the suns
      const air = rim(3.09, 0xff8040, 0.55);
      air.position.copy(deck.position);
      const low = glow(0xffa040, 1.5, { rays: 0.45 }), small = glow(0xff4a24, 0.85, { rays: 0.3 });
            view.add(deck, air, low, small);
      root.add(system, view);
      return (m, t, now) => {
        const a = now * 1.1;
        orange.position.set(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.11);
        red.position.set(-Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45);
        const b = now * 0.22 + 1.2;
        world.position.set(Math.cos(b) * 0.95, 0, Math.sin(b) * 0.95);
        body.material.uniforms.uFrom.value.copy(world.position).applyEuler(system.rotation);
        body.rotation.y = now * 0.6;
        system.visible = m < 0.5;
        view.visible = m >= 0.5;
        system.scale.setScalar(1 - smooth(m, 0, 0.5) * 0.4);
        const down = cycle(t, 18);
        low.position.set(-0.32 + down * 0.1, lerp(1.15, -0.3, down), -0.8);
        small.position.set(0.38 + down * 0.1, lerp(0.82, -0.55, down), -0.8);
        set(deck, "uA", smooth(m, 0.5, 1));
      };
    },
  });

  // ---------------------------------------------------------------- 6. 55 Cancri e: a world of glowing rock, right beside its star

  const cancri = scene({
    name: "cancri", second: "cancriair", noteKey: "cancriNote",
    note: ["Artist's picture: nobody has seen the surface. Lava and air are what the measurements suggest.", "Künstlerische Darstellung: Niemand hat die Oberfläche gesehen. Lava und Gashülle sind das, was die Messungen nahelegen.", "想像図:表面を見た人はいません。溶岩と大気は観測からの推定です。", "Художествено изображение: никой не е виждал повърхността. Лавата и въздухът са това, което подсказват измерванията."],
    label: { name: ["55 Cancri e", "55 Cancri e", "かに座55番星e", "55 Cancri e"], ly: 41 },
    place: far(133.15, 28.33, 41), angle: [18, 22],
    make(root) {
      const sun = starSurface({ hot: 0xfff6d8, mid: 0xffc040, cool: 0xd06808, cells: 9, spots: 0.15 });
      sun.scale.setScalar(1.5);
      sun.position.set(-2.1, 0.6, -2.2);
      const shine = glow(0xffb040, 6.5, { rays: 0.25, power: 0.8 });
      shine.position.copy(sun.position);
      const world = new THREE.Group();
      const rock = surface(ball(0.72), `vec3 q = normalize(vP); ${MU}
        float side = dot(normalize(vN), uSun);
        float day = smoothstep(-0.35, 0.8, side);
        float n = fbm(q * 3.5 + 7.0), fine = noise(q * 26.0);
        float crack = pow(1.0 - clamp(abs(fbm(q * 6.0) - 0.5) * 7.0, 0.0, 1.0), 2.0);
        float sea = smoothstep(0.46, 0.62, n + day * 0.28 - 0.12);
        float flow = fbm(q * 8.0 + vec3(uTime * 0.12, 0.0, uTime * 0.09));
        vec3 crust = vec3(0.09, 0.055, 0.045) * (0.6 + fine) * (0.4 + 1.6 * day);
        vec3 lava = mix(vec3(0.85, 0.12, 0.01), vec3(1.0, 0.78, 0.22), pow(clamp(flow * 1.5 - 0.2, 0.0, 1.0), 2.0)) * (0.55 + 0.75 * day);
        vec3 c = mix(crust + vec3(1.0, 0.3, 0.03) * crack * (0.35 + 0.8 * day), lava, sea);
        gl_FragColor = vec4(c * (0.55 + 0.45 * mu), 1.0);`, { uSun: { value: V(-1, 0.3, 0.5).normalize() } });
      const air = rim(0.77, 0xff8a50, 0.85);
      const thick = rim(0.95, 0xc0a0ff, 0);
      // gas bubbling up out of the molten rock
      const gas = points(Math.round(7000 * HALF), 79, (i, r) => ({ p: onBall(r), c: r() < 0.5 ? "#c8a8ff" : r() < 0.5 ? "#ffb080" : "#e8e0ff", s: 0.035, a: [r(), r(), r(), r()] }),
        `float life = fract(a.x + uTime * (0.08 + a.y * 0.08));
         p *= 0.73 + life * (0.16 + 0.22 * a.z);
         p += 0.05 * vec3(sin(uTime + a.w * 20.0), cos(uTime * 1.3 + a.x * 20.0), sin(uTime * 0.7 + a.y * 20.0)) * life;
         alpha = uA * sin(life * 3.14159) * 0.6; sz = 0.02 + 0.05 * life;`);
      // a tail of thin gas blown away from the star
      const tail = points(Math.round(2500 * HALF), 83, (i, r) => ({ p: [0, 0, 0], c: "#ff9a60", s: 0.04, a: [r(), r(), r(), r()] }),
        `float life = fract(a.x + uTime * 0.14); vec3 dir = normalize(vec3(1.0, -0.25, -0.2));
         p = dir * (0.6 + life * 1.5) + (vec3(a.y, a.z, a.w) - 0.5) * (0.5 + life * 0.8);
         alpha = (1.0 - life) * 0.35;`);
      world.add(rock, air, thick, gas, tail);
      root.add(shine, sun, world);
      return (m, t, now) => {
        rock.rotation.y = 0.9 + 0.3 * Math.sin(now * 0.2);
        set(gas, "uA", lerp(0.22, 1, m));
        set(thick, "uStrength", m * 0.75);
        set(air, "uStrength", lerp(0.85, 0.5, m));
        sun.rotation.y = now * 0.08;
        world.position.set(lerp(0.12, 0, m), lerp(-0.1, 0, m), 0);
        world.scale.setScalar(lerp(1, 1.2, m));
      };
    },
  });

  // ---------------------------------------------------------------- 7. the aurora of Jupiter

  const curtain = (radius, lat, height, color) => {
    const ring = Math.cos(lat * DEG) * radius, y = Math.sin(lat * DEG) * radius;
    const mesh = surface(new THREE.CylinderGeometry(ring * 1.02, ring, height, 180, 8, true), `
      float a = atan(vP.x, vP.z); float up = vUv.y;
      float ray = noise(vec3(cos(a) * 26.0, sin(a) * 26.0, uTime * 0.9)); float wide = noise(vec3(cos(a) * 5.0, sin(a) * 5.0, uTime * 0.35));
      float light = smoothstep(0.0, 0.12, up) * pow(clamp(1.0 - up, 0.0, 1.0), 1.7) * (0.15 + 1.9 * ray * ray) * (0.3 + 1.4 * wide);
      vec3 c = mix(uColor, vec3(0.75, 0.45, 1.0), smoothstep(0.2, 0.9, up));
      gl_FragColor = vec4(c * light * 2.3 * uA, 1.0);`, { uColor: { value: new THREE.Color(color) } }, SHELL);
    mesh.position.y = y + height / 2 - 0.01;
    return mesh;
  };

  const jupiteraurora = scene({
    name: "jupiteraurora", second: "jupiterpole", noteKey: "jupiterauroraNote",
    note: ["The real map of Jupiter. The aurora shines mostly in ultraviolet; here it is made visible.", "Die echte Jupiterkarte. Das Polarlicht leuchtet vor allem im Ultravioletten; hier ist es sichtbar gemacht.", "木星は実際の地図です。オーロラは主に紫外線で光るため、見えるように描いています。", "Истинска карта на Юпитер. Сиянието свети главно в ултравиолетово; тук е направено видимо."],
    label: { name: ["Jupiter: aurora", "Jupiter: Polarlicht", "木星のオーロラ", "Юпитер: полярно сияние"], where: ["at the poles", "an den Polen", "両極", "на полюсите"] },
    legend: [["#5fe0ff", "aurora: far bigger than the Earth", "Polarlicht: viel größer als die Erde", "オーロラ:地球よりずっと大きい", "сияние: много по-голямо от Земята"], ["#ffd766", "Io and its line to the pole", "Io und seine Spur zum Pol", "イオと極へ続く流れ", "Йо и следата му до полюса"]],
    place: bodyPlace("Jupiter"), angle: [12.5, 17],
    make(root) {
      const world = new THREE.Group();
      const body = planet(0.82, "textures/jupiter.jpg", [1.0, 0.3, 0.3], 0.05);
      body.scale.y = 0.935;
      const caps = new THREE.Group();
      for (const side of [1, -1]) {
        const cap = new THREE.Group();
        cap.add(curtain(0.775, 66, 0.11, 0x40d8ff), curtain(0.775, 75, 0.08, 0x60a0ff));
        if (side < 0) cap.rotation.x = Math.PI;
        cap.rotation.z = side * 0.09;
        caps.add(cap);
      }
      const moonAt = V(1.6, 0, 0);
      const io = new THREE.Group();
      io.add(surface(ball(0.055), "float n = fbm(normalize(vP) * 4.0); " + MU + " gl_FragColor = vec4(mix(vec3(0.95, 0.8, 0.3), vec3(0.75, 0.35, 0.1), n) * (0.3 + 0.9 * mu), 1.0);"), glow(0xffd766, 0.4, { power: 0.4 }));
      // the stream of charged particles from Io to the pole, one north and one south
      const stream = points(Math.round(2600 * HALF), 89, (i, r) => ({ p: [0, 0, 0], c: r() < 0.6 ? "#ffd766" : "#fff4c0", s: 0.026, a: [r(), i % 2, r(), r()] }),
        `float u = fract(a.x + uTime * 0.22); float side = a.y < 0.5 ? 1.0 : -1.0;
         float th = u * 1.19; float c = cos(th); float rad = 1.6 * c * c;
         float ang = uB; vec3 out0 = vec3(cos(ang), 0.0, -sin(ang));
         p = out0 * rad * c + vec3(0.0, side * rad * sin(th), 0.0) + (vec3(a.z, a.w, fract(a.z * 7.0)) - 0.5) * 0.025;
         alpha = smoothstep(0.0, 0.05, u) * (0.35 + 0.65 * u) * uA;`);
      const lines = [1, -1].map((side) => {
        const path = Array.from({ length: 50 }, (_, i) => {
          const th = (i / 49) * 1.19, c = Math.cos(th), rad = 1.6 * c * c;
          return V(rad * c, side * rad * Math.sin(th), 0);
        });
        return line(path, 0xb89a50, 0.45);
      });
      const track = line(Array.from({ length: 129 }, (_, i) => V(Math.cos((i / 128) * TAU) * 1.6, 0, Math.sin((i / 128) * TAU) * 1.6)), 0x8a7a50, 0.3);
      world.add(body, rim(0.835, 0xffd8b0, 0.35), caps, io, stream, track, ...lines);
      root.add(world);
      return (m, t, now) => {
        const a = 0.55 + now * 0.14;
        io.position.copy(moonAt).applyAxisAngle(V(0, 1, 0), a);
        lines.forEach((l) => (l.rotation.y = a));
        set(stream, "uA", 1 - m * 0.6);
        set(stream, "uB", a);
        body.rotation.y = now * 0.09;
        caps.children.forEach((c) => c.children.forEach((x) => set(x, "uA", smooth(t, 0.2, 3))));
        world.rotation.set(lerp(0.48, 1.2, m), 0, lerp(-0.12, 0, m));
        world.scale.setScalar(lerp(1, 1.22, m));
      };
    },
  });

  // ---------------------------------------------------------------- 8. 1859: a cloud from the Sun hits the Earth

  const carrington = scene({
    name: "carrington", second: "carringtonearth", noteKey: "carringtonNote",
    note: ["Not to scale: the Earth would be tiny and far away. The cloud took about 18 hours.", "Nicht maßstäblich: Die Erde wäre winzig und weit weg. Die Wolke brauchte etwa 18 Stunden.", "縮尺は正しくありません。実際の地球はずっと小さく遠くにあります。雲は約18時間で届きました。", "Не в мащаб: Земята би била мъничка и далечна. Облакът е пътувал около 18 часа."],
    label: { name: ["Solar storm", "Sonnensturm", "太陽嵐", "Слънчева буря"], where: ["1859", "1859", "1859年", "1859 г."] },
    legend: [["#ff8a40", "cloud of charged gas from the Sun", "Wolke aus geladenem Gas von der Sonne", "太陽から出た荷電ガスの雲", "облак зареден газ от Слънцето"], ["#50ffa0", "aurora", "Polarlicht", "オーロラ", "полярно сияние"]],
    place: far(192.9, 27.1, 30), angle: [13, 19],
    make(root) {
      const storm = new THREE.Group();
      const sunAt = V(-0.6, 1.05, -0.4), earthAt = V(0.35, -0.72, 0.25);
      const sun = starSurface({ hot: 0xfff0c0, mid: 0xffa028, cool: 0xb03c06, cells: 6, spots: 0.45 });
      sun.scale.setScalar(0.62);
      sun.position.copy(sunAt);
      const heat = glow(0xff9030, 1.8, { power: 0.55 });
      heat.position.copy(sunAt);
      const flash = glow(0xfff4d8, 1.7, { rays: 0.9 });
      const dir = earthAt.clone().sub(sunAt);
      const length = dir.length();
      dir.normalize();
      flash.position.copy(sunAt).addScaledVector(dir, 0.6);
      const cloud = points(Math.round(6000 * HALF), 97, (i, r) => {
        const d = dir.clone().add(V(gauss(r), gauss(r), gauss(r)).multiplyScalar(0.23)).normalize();
        return { p: d.toArray(), c: r() < 0.45 ? "#ff8a40" : r() < 0.5 ? "#ffc070" : "#ff5030", s: 0.035, a: [r(), r(), r(), r()] };
      }, `float go = uA - a.x * a.x * 0.35; float on = step(0.0, go) * step(go, 1.25);
          vec3 sunAt = vec3(-0.6, 1.05, -0.4);
          float wob = 0.04 * sin(uTime * 3.0 + a.y * 30.0);
          p = sunAt + p * (0.6 + go * ${length.toFixed(3)}) + vec3(wob, -wob, wob);
          alpha = on * (1.0 - smoothstep(0.95, 1.25, go)) * (0.18 + 0.32 * a.z); sz = 0.015 + 0.028 * a.w * clamp(go + 0.3, 0.0, 1.0);`);
      const home = new THREE.Group();
      home.position.copy(earthAt);
      const tilted = new THREE.Group();
      const globe = planet(0.3, "textures/earth_day.jpg", sunAt.clone().sub(earthAt).normalize().toArray(), 0.14);
      const crowns = [1, -1].map((side) => {
        const g = new THREE.Group();
        g.add(curtain(0.3, 62, 0.11, 0x50ffa0), curtain(0.3, 50, 0.08, 0xff5070));
        if (side < 0) g.rotation.x = Math.PI;
        tilted.add(g);
        return g;
      });
      // the magnetic field: squeezed on the side of the Sun, drawn out behind
      const field = new THREE.Group();
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * TAU;
        for (const L of [0.55, 0.82]) {
          const path = [];
          for (let i = 0; i <= 40; i++) {
            const th = -1.2 + (2.4 * i) / 40, c = Math.cos(th), rad = L * c * c;
            path.push(V(Math.cos(ang) * rad * c, rad * Math.sin(th), Math.sin(ang) * rad * c));
          }
          field.add(line(path, 0x6ab0ff, 0.3));
        }
      }
      tilted.add(globe, rim(0.315, 0x70b0ff, 0.9), field);
      tilted.rotation.z = -0.3;
      home.add(tilted);
      storm.add(heat, sun, cloud, flash, home);
      root.add(storm);
      return (m, t, now) => {
        const u = cycle(t, 12);
        const go = u * 1.9 - 0.15;
        const hit = smooth(go, 0.82, 1.0) * (1 - smooth(u, 0.85, 1));
        set(flash, "uPower", (1 - m) * Math.exp(-Math.pow((u - 0.08) * 18, 2)) * 1.3);
        set(cloud, "uA", lerp(go, ((now * 0.25) % 1) * 1.25, m));
        const shine = lerp(0.12 + hit * 1.2, 1.15, m);
        crowns.forEach((g) => g.children.forEach((x, i) => set(x, "uA", i ? shine * lerp(hit * 0.7, 0.8, m) : shine)));
        // the second view: the Earth alone and near, the aurora reaching far south
        crowns.forEach((g) => (g.children[1].scale.set(lerp(1, 1.2, m), 1, lerp(1, 1.2, m)), (g.children[1].position.y = lerp(0.27, 0.2, m))));
        field.scale.set(lerp(1, 0.86, hit), 1, 1);
        globe.rotation.y = 4.2 + now * 0.08;
        sun.rotation.y = now * 0.07;
        home.position.copy(earthAt).lerp(V(0, 0, 0.3), m);
        root.scale.setScalar(1);
        home.scale.setScalar(lerp(1, 2.7, m));
        sun.visible = heat.visible = cloud.visible = m < 0.5;
        field.visible = m < 0.5;
        tilted.rotation.x = lerp(0, 0.35, m);
      };
    },
  });

  // ---------------------------------------------------------------- 9. the Webb telescope: 18 mirrors of gold behind a shield of five layers

  const webb = scene({
    name: "webb", second: "webbfold", noteKey: "webbNote",
    note: ["A simplified model of the telescope.", "Ein vereinfachtes Modell des Teleskops.", "望遠鏡を簡略化した模型です。", "Опростен модел на телескопа."],
    label: { name: ["Webb telescope", "Webb-Teleskop", "ウェッブ望遠鏡", "Телескоп Уеб"], where: ["1.5 million km", "1,5 Mio. km", "150万km", "1,5 млн. км"] },
    place: far(192.9, 27.1, 30), angle: [12.5, 18],
    make(root) {
      const craft = new THREE.Group();
      const gold = `vec3 n = normalize(vN), v = normalize(vV); vec3 r = reflect(-v, n);
        float a = pow(max(dot(r, normalize(vec3(0.5, 0.6, 0.6))), 0.0), 5.0), b = pow(max(dot(r, normalize(vec3(-0.7, 0.1, 0.7))), 0.0), 14.0);
        float sweep = exp(-pow((vP.x + vP.y * 0.6 - mod(uTime * 0.5, 5.0) + 2.5) * 5.0, 2.0));
        float grain = noise(vec3(r.xy * 7.0, 1.0));
        vec3 c = vec3(1.0, 0.66, 0.18) * (0.3 + 0.18 * grain + 0.35 * max(r.y, 0.0)) + vec3(1.0, 0.85, 0.5) * (a * 0.75 + b * 0.9 + sweep * 0.35);
        gl_FragColor = vec4(c, 1.0);`;
      // 18 hexagons in two rings round the empty middle
      const size = 0.165, mirrors = new THREE.Group(), wings = [new THREE.Group(), new THREE.Group()];
      const hex = new THREE.CylinderGeometry(size * 0.965, size * 0.965, 0.03, 6).rotateX(Math.PI / 2);
      for (let q = -2; q <= 2; q++) {
        for (let r = -2; r <= 2; r++) {
          if (Math.abs(q + r) > 2 || (!q && !r)) continue;
          const x = size * 1.5 * q, y = size * Math.sqrt(3) * (r + q / 2);
          const seg = surface(hex, gold, {}, { transparent: false });
          seg.add(new THREE.LineSegments(new THREE.EdgesGeometry(hex), new THREE.LineBasicMaterial({ color: 0x4a3008 })));
          seg.position.set(x, y, (x * x + y * y) * 0.16);
          seg.rotation.set(-y * 0.55, x * 0.55, 0);
          const wing = Math.abs(q) === 2 ? wings[q > 0 ? 1 : 0] : null;
          (wing ?? mirrors).add(seg);
        }
      }
      wings.forEach((w, i) => {
        const hinge = new THREE.Group();
        hinge.position.x = (i ? 1 : -1) * size * 2.25;
        for (const seg of [...w.children]) {
          seg.position.x -= hinge.position.x;
          hinge.add(seg);
        }
        mirrors.add(hinge);
        wings[i] = hinge;
      });
      mirrors.position.y = 0.3;
      const dark = new THREE.MeshBasicMaterial({ color: 0x24242c });
      const rod = (a, b, radius = 0.009) => {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 6), new THREE.MeshBasicMaterial({ color: 0x55555f }));
        mesh.position.copy(a).lerp(b, 0.5);
        mesh.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
        return mesh;
      };
      const tip = V(0, 0.3, 0.95);
      const second = surface(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 24).rotateX(Math.PI / 2), gold, {}, { transparent: false });
      second.position.copy(tip);
      craft.add(mirrors, second, rod(V(0, 1.0, 0.1), tip), rod(V(-0.42, -0.12, 0.05), tip), rod(V(0.42, -0.12, 0.05), tip));
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.2), dark);
      back.position.set(0, 0.3, -0.14);
      craft.add(back, rod(V(0, 0.15, -0.14), V(0, -0.52, -0.05), 0.035));
      // the sunshield: five thin layers shaped like a kite
      const kite = new THREE.Shape();
      [[0, 1.0], [0.55, 0.62], [1.25, 0.12], [1.25, -0.12], [0.55, -0.62], [0, -1.0], [-0.55, -0.62], [-1.25, -0.12], [-1.25, 0.12], [-0.55, 0.62]]
        .forEach(([x, y], i) => kite[i ? "lineTo" : "moveTo"](x, y * 0.82));
      const shield = [0, 1, 2, 3, 4].map((i) => {
        const geo = new THREE.ShapeGeometry(kite).rotateX(-Math.PI / 2);
        const layer = surface(geo, `vec3 n = normalize(vN), v = normalize(vV); float mu = min(abs(dot(n, v)), 1.0);
          float fold = noise(vec3(vP.x * 9.0, vP.z * 9.0, uLayer)) * 0.6 + noise(vec3(vP.x * 30.0, vP.z * 4.0, uLayer)) * 0.4;
          vec3 c = mix(vec3(0.62, 0.5, 0.75), vec3(0.95, 0.88, 0.98), fold) * (0.35 + 0.65 * mu) * (1.0 - uLayer * 0.09) + vec3(1.0) * pow(fold, 6.0) * 0.6;
          gl_FragColor = vec4(c, 1.0);`, { uLayer: { value: i } }, { side: THREE.DoubleSide });
        layer.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(kite.getPoints().map((p) => V(p.x, 0, -p.y))), new THREE.LineBasicMaterial({ color: 0xffd8ff })));
        layer.position.y = -0.52 - i * 0.055;
        craft.add(layer);
        return layer;
      });
      const bus = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.3), new THREE.MeshBasicMaterial({ color: 0x8a7440 }));
      bus.position.y = -0.9;
      craft.add(bus);
      craft.position.y = 0.05;
      const shine = glow(0xffc060, 1.7, { power: 0.08 });
      shine.position.y = 0.3;
      root.add(shine, craft);
      return (m, t, now) => {
        // open when you come; in the second view it folds up and opens again
        const open = lerp(1, smooth(0.5 - 0.5 * Math.cos(now * 0.55), 0.15, 0.85), m);
        wings.forEach((w, i) => (w.rotation.y = (i ? 1 : -1) * (1 - open) * 1.75));
        shield.forEach((layer, i) => (layer.scale.set(lerp(0.35, 1, open), 1, 1), (layer.position.y = -0.52 - i * lerp(0.012, 0.055, open))));
        craft.rotation.set(0.12, -0.45 + 0.55 * Math.sin(now * 0.22), 0);
      };
    },
  });

  // ---------------------------------------------------------------- 10. the golden record of the two Voyagers

  const record = scene({
    name: "record", second: "recordplay", noteKey: "recordNote",
    note: ["A model: the lines on the label are only an impression of the real cover drawing.", "Ein Modell: Die Linien sind der echten Zeichnung auf der Hülle nur nachempfunden.", "模型です。線は実物のカバーの図をまねたものです。", "Модел: линиите само наподобяват истинската рисунка върху капака."],
    label: { name: ["Golden record", "Goldene Platte", "ゴールデンレコード", "Златната плоча"], where: ["Voyager", "Voyager", "ボイジャー", "Вояджър"] },
    place: outPlace, angle: [12.5, 17],
    make(root) {
      const disc = new THREE.Group();
      const face = surface(new THREE.CircleGeometry(1, 200), `float r = length(vP.xy), a = atan(vP.y, vP.x);
        vec3 n = normalize(vN), v = normalize(vV); float tilt = dot(n, v);
        float groove = 0.5 + 0.5 * sin(r * 520.0);
        float sheen = pow(abs(cos(a - 0.8 - tilt * 2.5 + uTime * 0.25)), 24.0) + 0.6 * pow(abs(cos(a + 0.9 + tilt * 3.0 + uTime * 0.17)), 60.0);
        float band = smoothstep(0.36, 0.38, r) * (1.0 - smoothstep(0.95, 0.97, r));
        float gap = 1.0 - 0.45 * step(0.985, sin(r * 23.0));
        vec3 gold = vec3(1.0, 0.68, 0.2);
        vec3 c = gold * (0.32 + band * (0.16 * groove * gap + 0.75 * sheen) + (1.0 - band) * 0.22) + vec3(1.0, 0.95, 0.75) * sheen * band * 0.45;
        c += gold * 0.35 * smoothstep(0.012, 0.0, abs(r - 0.985));
        c *= 0.9 + 0.2 * noise(vec3(vP.xy * 40.0, 1.0));
        c *= smoothstep(0.025, 0.032, r);
        gl_FragColor = vec4(c, 1.0);`, {}, { side: THREE.DoubleSide });
      // the map of the pulsars, scratched into the middle: it says where we are
      const marks = [];
      const rn = mulberry(101);
      const home = V(-0.08, 0, 0.004);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU + rn() * 0.3, len = 0.1 + rn() * 0.2;
        const end = V(home.x + Math.cos(a) * len, Math.sin(a) * len, 0.004);
        marks.push(home.clone(), end);
        for (let k = 1; k < 6; k++) {
          const at = home.clone().lerp(end, 0.4 + k * 0.1), side = V(-Math.sin(a), Math.cos(a), 0).multiplyScalar(k % 2 ? 0.012 : 0.006);
          marks.push(at.clone().add(side), at.clone().sub(side));
        }
      }
      const map = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(marks), new THREE.LineBasicMaterial({ color: 0x4a2c00 }));
      disc.add(face, map);
      // sounds and pictures, rising from the record
      const song = points(Math.round(5000 * HALF), 103, (i, r) => ({ p: [0, 0, 0], c: ["#ffd766", "#9fe0ff", "#ff9ac0", "#b0ffb0", "#ffffff"][i % 5], s: 0.03, a: [r(), i % 5, r(), r()] }),
        `float u = fract(a.x + uTime * 0.09); float k = a.y;
         float ang = k * 1.2566 + u * 7.0 + uTime * 0.2; float rad = 0.45 + u * 0.95;
         p = vec3(cos(ang) * rad, sin(ang) * rad, 0.05 + u * 0.55 + sin(u * 60.0 + k * 2.0 + uTime * 4.0) * 0.05 * (0.3 + a.z));
         p.xy += (vec2(a.z, a.w) - 0.5) * 0.03;
         alpha = uA * sin(u * 3.14159); sz = 0.018 + 0.028 * a.w;`);
      disc.add(song);
      const back = glow(0xffb040, 3.4, { power: 0.3 });
      back.position.z = -0.3;
      const spark = glow(0xfff0c0, 0.7, { rays: 1, power: 0 });
      root.add(back, disc, spark);
      return (m, t, now) => {
        disc.rotation.set(lerp(-0.25, -0.95, m), lerp(0.55 * Math.sin(now * 0.35), 0, m), lerp(0, now * 0.5, m));
        set(song, "uA", m * 0.9);
        const flash = cycle(now, 5);
        spark.position.set(-0.55 + flash * 0.5, 0.55, 0.4);
        set(spark, "uPower", (1 - m) * Math.exp(-Math.pow((flash - 0.5) * 9, 2)) * 0.9);
      };
    },
  });

  return { einstein, cmb, cosmicweb: web, cartwheel, kepler16, cancri, jupiteraurora, carrington, webb, record };
}

export const MORE_VIEWS = { einsteinside: "einstein", cmbseeds: "cmb", cosmicwebdark: "cosmicweb", cartwheelhit: "cartwheel", kepler16sunset: "kepler16", cancriair: "cancri", jupiterpole: "jupiteraurora", carringtonearth: "carrington", webbfold: "webb", recordplay: "record" };
