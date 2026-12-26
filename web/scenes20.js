// The 3D pictures of ten more discoveries (the Einstein Cross, the oldest light, the cosmic web, the Cartwheel galaxy, Kepler-16b,
// 55 Cancri e, Jupiter's aurora, the solar storm of 1859, the Webb telescope, Voyager's golden record). Built from the same parts as
// scenes10.js. All are artist's pictures; Jupiter and the Earth wear the real maps of the project.

export function makeMoreScenes({ THREE, kit, starSurface, mulberry, isMobile, loadMap, bodyPlace, outPlace }) {
  const { pick, points, surface, ball, glow, rim, set, scene, far, stepAt, SHELL, ADD, HALF, DEG, smooth, clamp } = kit;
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
  function planet(radius, file, sun = [1, 0.25, 0.7], night = 0.08, depth = 1) {
    const map = loadMap(file);
    const mesh = new THREE.Mesh(
      ball(radius),
      new THREE.ShaderMaterial({
        uniforms: { uMap: { value: map }, uSun: { value: V(...sun).normalize() }, uNight: { value: night }, uDepth: { value: depth } },
        vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main() { vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform sampler2D uMap; uniform vec3 uSun; uniform float uNight, uDepth; varying vec2 vUv; varying vec3 vN, vV;
          void main() {
            vec3 n = normalize(vN);
            float day = smoothstep(-0.25, 0.65, dot(n, uSun));
            float mu = clamp(dot(n, normalize(vV)), 0.0, 1.0);
            vec3 c = texture2D(uMap, vUv).rgb;
            c = pow(max(c, 0.0), vec3(uDepth));
            float grey = dot(c, vec3(0.3, 0.59, 0.11));
            c = max(mix(vec3(grey), c, 1.0 + (uDepth - 1.0) * 0.8), 0.0);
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
    captions: [
      ["Four points of light in a cross", "Vier Lichtpunkte als Kreuz", "十字に並ぶ4つの光", "Четири светли точки в кръст"],
      ["But it is one single quasar", "Aber es ist ein einziger Quasar", "実はたった1つのクエーサー", "Но това е един-единствен квазар"],
      ["The galaxy in front bends its light", "Die Galaxie davor biegt sein Licht", "手前の銀河が光を曲げます", "Галактиката отпред огъва светлината"],
      ["Four ways lead around it to us", "Vier Wege führen um sie herum zu uns", "4つの道を通って光が届きます", "Четири пътя водят около нея към нас"],
    ],
    make(root) {
      const lens = new THREE.Group();
      lens.add(points(Math.round(9000 * HALF), 41, (i, r) => {
        const d = Math.abs(gauss(r)) * 0.17, a = r() * TAU + d * 9 * (i % 2 ? 1 : 0.9);
        return { p: [Math.cos(a) * d * 1.5, Math.sin(a) * d * 0.75, gauss(r) * 0.04], c: d < 0.1 ? "#fff0c8" : d < 0.25 ? "#ffc888" : "#b88a78", s: 0.016 };
      }, "alpha = 0.55;"));
      lens.add(glow(0xffcf90, 0.75, { power: 0.75 }));
      // the galaxy in front is a barred spiral: a bar through the middle, two arms with young blue stars and dark dust beside them
      lens.add(points(Math.round(14000 * HALF), 42, (i, r) => {
        const kind = i % 10, side = i % 2 ? 1 : -1;
        if (kind < 3) return { p: [gauss(r) * 0.13, gauss(r) * 0.028, gauss(r) * 0.02], c: r() < 0.7 ? "#ffe2a8" : "#ffc880", s: 0.012 };
        const u = r(), th = u * 4.2, rad = 0.2 + u * 0.55;
        const a = th + (side > 0 ? 0 : Math.PI) + gauss(r) * 0.14;
        const rr = rad + gauss(r) * 0.03;
        return { p: [Math.cos(a) * rr * 1.25, Math.sin(a) * rr * 0.72, gauss(r) * 0.015], c: r() < 0.55 ? "#a8c8ff" : r() < 0.12 ? "#ff90b0" : "#d8b8a0", s: 0.008 + 0.02 * r() * r() * (1 - u * 0.5) };
      }, "alpha = 0.5 * (0.7 + 0.3 * sin(uTime * 0.8 + a.z * 40.0));"));
      // far galaxies and stars round about, for the depth
      root.add(points(Math.round(900 * HALF), 44, (i, r) => ({ p: [(r() - 0.5) * 3.4, (r() - 0.5) * 3.4, -1.4 - r()], c: ["#ffd8b0", "#b8d0ff", "#ffffff", "#ffb090"][i % 4], s: 0.008 + 0.03 * r() * r() * r() }),
        "alpha = 0.3 + 0.5 * a.y;"));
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
        float near = pow(abs(cos(a * 2.0 - 0.15)), 6.0); float x = (r - 0.555 - 0.015 * (noise(vec3(a * 4.0, 1.0, uTime * 0.2)) - 0.5)) / (0.028 + 0.03 * near);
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
      // the quasar itself: a glowing disc round a black hole, with two jets
      const core = new THREE.Group();
      core.position.copy(quasar.position);
      const swirl = surface(new THREE.RingGeometry(0.06, 0.34, 96, 8), "float r = length(vP.xy), a = atan(vP.y, vP.x); float n = fbm(vec3(cos(a + uTime * 1.4 - r * 14.0) * 3.0, sin(a + uTime * 1.4 - r * 14.0) * 3.0, r * 22.0)); float x = (r - 0.06) / 0.28; gl_FragColor = vec4(mix(vec3(1.0, 0.92, 0.8), vec3(0.45, 0.55, 1.0), x) * pow(max(1.0 - x, 0.0), 1.5) * smoothstep(0.0, 0.08, x) * (0.3 + 1.6 * n * n) * uA * 1.5, 1.0);", {}, SHELL);
      swirl.rotation.x = -1.2;
      core.add(swirl);
      for (const s of [1, -1]) {
        const jet = surface(new THREE.CylinderGeometry(0.075, 0.006, 0.75, 24, 1, true), "float n = fbm(vec3(vUv.x * 14.0, vUv.y * 7.0 - uTime * 3.0, 1.0)); gl_FragColor = vec4(vec3(0.6, 0.75, 1.0) * pow(max(1.0 - vUv.y, 0.0), 1.3) * (0.3 + n) * uA, 1.0);", {}, SHELL);
        jet.position.y = s * 0.4;
        if (s < 0) jet.rotation.z = Math.PI;
        core.add(jet);
      }
      root.add(quasar, ways, us, core);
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
        core.visible = m > 0.5;
        core.children.forEach((o) => set(o, "uA", m));
        return m > 0.5 ? 3 : stepAt(Math.max(0, t) % 18, [6, 12, 18]);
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
    captions: [
      ["At first the universe was a glowing fog", "Am Anfang war das All ein glühender Nebel", "初めの宇宙は光る霧でした", "В началото Вселената е била светеща мъгла"],
      ["After 380,000 years the fog clears", "Nach 380.000 Jahren klart er auf", "38万年後、霧が晴れます", "След 380 000 години мъглата се разсейва"],
      ["This light still reaches us from all sides", "Dieses Licht kommt noch heute von überall", "その光は今も全方向から届きます", "Тази светлина още идва отвсякъде"],
      ["Spread out flat: the baby picture of the universe", "Flach ausgebreitet: das Babyfoto des Alls", "平らに広げると宇宙の赤ちゃん写真", "Разгъната: бебешката снимка на Вселената"],
      ["From the warmer spots galaxies grew", "Aus den wärmeren Flecken wurden Galaxien", "温かい斑点から銀河が生まれました", "От топлите петна израснали галактиките"],
    ],
    make(root) {
      // the ball is a sheet that can be rolled out flat into the oval map (the Mollweide picture, as the measurements are shown)
      const roll = `
        float lon = (uv.x - 0.5) * 6.2831853, lat = (uv.y - 0.5) * 3.1415927;
        float th = lat;
        for (int i = 0; i < 6; i++) th -= (2.0 * th + sin(2.0 * th) - 3.1415927 * sin(lat)) / max(2.0 + 2.0 * cos(2.0 * th), 0.02);
        vec3 flat1 = vec3(lon / 3.1415927 * cos(th) * 1.3, sin(th) * 0.65, 0.0);
        vec3 round1 = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
        p = mix(round1, flat1, uB);
        n = normalize(mix(round1, vec3(0.0, 0.0, 1.0), uB));
        vQ = round1;`;
      const sky = surface(new THREE.PlaneGeometry(2, 1, 180, 90), `vec3 q = normalize(vQ); ${MU}
        // the mottling: spots of many sizes, the middle size strongest (as in the real measurement)
        float n = fbm(q * 4.0 + 3.0) * 0.3 + noise(q * 11.0) * 0.25 + noise(q * 23.0 + 5.0) * 0.27 + noise(q * 47.0) * 0.12 + noise(q * 95.0) * 0.06;
        float k = clamp((n - 0.5) * 2.9 + 0.5, 0.0, 1.0);
        vec3 c = mix(vec3(0.01, 0.04, 0.28), vec3(0.03, 0.32, 0.85), smoothstep(0.08, 0.32, k));
        c = mix(c, vec3(0.45, 0.78, 0.9), smoothstep(0.32, 0.47, k));
        c = mix(c, vec3(0.93, 0.92, 0.84), smoothstep(0.47, 0.53, k));
        c = mix(c, vec3(1.0, 0.72, 0.2), smoothstep(0.53, 0.68, k));
        c = mix(c, vec3(0.62, 0.08, 0.02), smoothstep(0.72, 0.92, k));
        vec3 drift = vec3(uTime * 0.11, uTime * 0.07, -uTime * 0.09);
        float smoke = fbm(q * 3.0 + drift + fbm(q * 6.0 - drift) * 1.6);
        vec3 fire = mix(vec3(0.75, 0.2, 0.02), vec3(1.0, 0.82, 0.45), smoothstep(0.3, 0.75, smoke));
        float cleared = smoothstep(smoke - 0.12, smoke + 0.12, uClear * 1.3 - 0.15);
        float shade = mix(0.35 + 0.75 * sqrt(mu), 1.0, uB);
        gl_FragColor = vec4(mix(fire * (0.7 + 0.5 * mu), c * shade, cleared) * uA, 1.0);`, { uClear: { value: 1 } }, { side: THREE.DoubleSide }, roll);
      sky.material.vertexShader = "varying vec3 vQ;\n" + sky.material.vertexShader;
      sky.material.fragmentShader = "varying vec3 vQ;\n" + sky.material.fragmentShader;
      sky.frustumCulled = false;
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
        const on = smooth(t, 0.1, 1.6);
        const c = Math.max(0, t) % 30;
        const clear = smooth(c, 5, 10);
        const flat = (1 - m) * smooth(c, 15.5, 19) * (1 - smooth(c, 27.5, 30));
        set(sky, "uA", on * lerp(1, 0.28, m));
        set(sky, "uClear", lerp(clear, 1, m));
        set(sky, "uB", flat);
        set(halo, "uStrength", on * lerp(0.6, 0.2, m) * (1 - flat) * (1 + 1.5 * (1 - clear)));
        set(seeds, "uA", smooth(m, 0.35, 1));
        seeds.visible = m > 0.01;
        sky.rotation.y = lerp(now * 0.12, 0, flat) % (Math.PI * 2);
        if (flat > 0) sky.rotation.y = (((now * 0.12) % (Math.PI * 2)) - Math.PI) * (1 - flat) + Math.PI * (1 - flat);
        seeds.rotation.y = now * 0.12;
        return m > 0.5 ? 4 : stepAt(c, [5, 10.5, 16, 30]);
      };
    },
  });

  // ---------------------------------------------------------------- 3. the cosmic web: galaxies along threads, empty rooms between

  const web = scene({
    name: "cosmicweb", second: "cosmicwebdark", noteKey: "cosmicwebNote",
    note: ["A model picture, not a map of real galaxies.", "Ein Modellbild, keine Karte wirklicher Galaxien.", "これはモデル図で、実際の銀河の地図ではありません。", "Моделно изображение, не е карта на истински галактики."],
    label: { name: ["Cosmic web", "Kosmisches Netz", "宇宙の大規模構造", "Космическата мрежа"], where: ["the largest structure", "die größte Struktur", "最大の構造", "най-голямата структура"] },
    legend: [["#ffd9a0", "galaxies", "Galaxien", "銀河", "галактики"], ["#8a6cff", "dark matter, the hidden scaffold", "Dunkle Materie, das unsichtbare Gerüst", "暗黒物質:見えない骨組み", "тъмна материя, скритото скеле"]],
    place: far(195, 28, 3e8), angle: [18, 23],
    captions: [
      ["This is how matter is spread in the universe", "So ist die Materie im All verteilt", "宇宙の物質はこう広がっています", "Така е разпръсната материята"],
      ["Each dot is a whole galaxy", "Jeder Punkt ist eine ganze Galaxie", "点の一つ一つが銀河です", "Всяка точка е цяла галактика"],
      ["In the knots: thousands of galaxies", "In den Knoten: Tausende Galaxien", "結び目には何千もの銀河", "Във възлите: хиляди галактики"],
      ["Between them: huge empty rooms", "Dazwischen: riesige leere Räume", "その間は巨大な空洞", "Между тях: огромни празнини"],
    ],
    make(root) {
      const r = mulberry(53);
      const nodes = [];
      while (nodes.length < 44) {
        const p = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
        if (p.length() < 1.12 && nodes.every((q) => q.distanceTo(p) > 0.37)) nodes.push(p);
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
      const matter = along(Math.round(30000 * HALF), 59, 0.016, ["#5a3cff", "#8a6cff", "#3a50c8"], 0.028, "alpha = uA * (0.2 + 0.22 * a.y);");
      const galaxies = along(Math.round(13000 * HALF), 61, 0.007, ["#ffd9a0", "#fff4e0", "#a8c8ff", "#ffb070"], 0.016,
        "float tw = pow(max(0.0, sin(uTime * 1.7 + a.z * 70.0)), 20.0); alpha = uA * (0.55 + 0.45 * a.y + tw); sz *= 1.0 + tw;");
      const knots = nodes.map((p, i) => {
        const g = glow(i % 3 ? 0xffc080 : 0xfff0d8, 0.18 + 0.2 * r(), { power: 0.6 });
        g.position.copy(p);
        root.add(g);
        return g;
      });
      // side threads that branch off, and the swarms of galaxies in the knots
      const fine = points(Math.round(12000 * HALF), 63, (i, rn) => {
        const k = Math.floor(rn() * threads.length), [a, b] = threads[k], seed = mulberry(900 + (i % 160));
        const [c, d] = threads[Math.floor(seed() * threads.length)];
        const from = nodes[c].clone().lerp(nodes[d], 0.2 + 0.6 * seed());
        const to = from.clone().add(new THREE.Vector3(seed() - 0.5, seed() - 0.5, seed() - 0.5).multiplyScalar(0.55));
        const u = rn(), p = from.lerp(to, u);
        return { p: [p.x + gauss(rn) * 0.008 + Math.sin(u * 9) * 0.012, p.y + gauss(rn) * 0.008, p.z + gauss(rn) * 0.008], c: rn() < 0.6 ? "#7a62e8" : "#c8b0ff", s: 0.009 + 0.012 * rn() * rn() };
      }, "alpha = uA * (0.18 + 0.3 * a.y);");
      const swarms = points(Math.round(9000 * HALF), 65, (i, rn) => {
        const n = nodes[i % nodes.length], wide = 0.022 + 0.02 * ((i % nodes.length) % 3);
        return { p: [n.x + gauss(rn) * wide, n.y + gauss(rn) * wide, n.z + gauss(rn) * wide], c: ["#fff4e0", "#ffd9a0", "#ffb070", "#cfe0ff"][Math.floor(rn() * 4)], s: 0.007 + 0.022 * rn() * rn() * rn() };
      }, "float tw = pow(max(0.0, sin(uTime * 1.9 + a.z * 70.0)), 24.0); alpha = uA * (0.45 + 0.5 * a.y + tw); sz *= 1.0 + tw;");
      root.add(matter, galaxies, fine, swarms);
      return (m, t, now) => {
        const on = smooth(t, 0, 2.5);
        const c = Math.max(0, t) % 28;
        const close0 = smooth(c, 5, 13) * (1 - smooth(c, 17, 26));
        set(matter, "uA", lerp(0.3, 1.2, m) * on * (1 - 0.35 * close0));
        set(galaxies, "uA", lerp(0.85, 0.08, m) * on * (1 - 0.35 * close0));
        set(fine, "uA", lerp(0.7, 1.3, m) * on);
        set(swarms, "uA", lerp(0.7, 0.06, m) * on * (1 - 0.45 * close0));
        knots.forEach((g) => set(g, "uPower", lerp(0.3, 0.08, m) * on * (1 - 0.5 * close0)));
        // a slow breath: far away and whole, then close to a knot, and back
        const close = close0;
        const size = lerp(0.82, 1.65, close);
        root.rotation.set(0.3 + 0.12 * Math.sin(now * 0.11), now * 0.07, 0);
        root.scale.setScalar(size);
        root.position.copy(nodes[3]).applyEuler(root.rotation).multiplyScalar(-size * close * 0.7);
        return stepAt(c, [6, 11, 18, 28]);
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
    captions: [
      ["A galaxy shaped like a wheel", "Eine Galaxie wie ein Wagenrad", "車輪の形をした銀河", "Галактика като колело"],
      ["Pink clouds: here new stars are born", "Rosa Wolken: Hier entstehen neue Sterne", "ピンクの雲で新しい星が誕生", "Розови облаци: тук се раждат звезди"],
      ["A small galaxy shot through the middle", "Eine kleine Galaxie schoss mitten hindurch", "小さな銀河が中心を突き抜けました", "Малка галактика минава през средата"],
      ["The blow sends out a ring, like a wave", "Der Stoß schickt einen Ring aus, wie eine Welle", "衝撃が波のように輪を広げます", "Ударът праща пръстен като вълна"],
    ],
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
      // the nebulae: knots of glowing hydrogen (pink) and blue haze on the outer ring, brown dust along the inner one and the spokes
      const gasA = mulberry(75);
      const knotAt = Array.from({ length: 46 }, (_, k) => ({ ang: (k / 46) * TAU + gasA() * 0.18, size: 0.02 + gasA() * gasA() * 0.07, pink: gasA() < 0.62, off: (gasA() - 0.5) * 0.09 }));
      const nebulae = points(Math.round(9000 * HALF), 76, (i, r) => {
        const k = knotAt[i % knotAt.length];
        return { p: [0, 0, 0], c: k.pink ? (r() < 0.7 ? "#ff4f8a" : "#ffb0d0") : r() < 0.6 ? "#4f8cff" : "#a8d8ff", s: k.size * (0.7 + 1.3 * r() * r()), a: [k.ang, k.off + gauss(r) * k.size * 0.8, gauss(r) * k.size * 1.3, r()] };
      }, `float ang = a.x + uTime * 0.03 + a.z / max(uA, 0.2);
          float rad = uA * (1.0 + a.y);
          p = vec3(cos(ang) * rad, sin(ang) * rad, (a.w - 0.5) * 0.06);
          alpha = uB * (0.13 + 0.14 * a.w);`);
      const dust = points(Math.round(7000 * HALF), 78, (i, r) => ({ p: [0, 0, 0], c: r() < 0.5 ? "#8a4a30" : r() < 0.5 ? "#b06a40" : "#6a4a70", s: 0.04 + 0.08 * r() * r(), a: [r() * TAU, r(), r(), r()] }),
        `float k = a.y; float ang = a.x + uTime * 0.03; float rad;
         if (k < 0.4) rad = uA * (0.29 + (a.z - 0.5) * 0.12);
         else if (k < 0.75) { ang = (floor(a.x / 6.28318 * 13.0) + 0.5) / 13.0 * 6.28318 + uTime * 0.03 + a.z * 0.45 + (a.w - 0.5) * 0.14; rad = uA * mix(0.3, 0.95, a.z); }
         else rad = uA * (1.06 + (a.z - 0.5) * 0.14);
         p = vec3(cos(ang) * rad, sin(ang) * rad, (a.w - 0.5) * 0.05); alpha = uB * 0.11;`);
      const core = glow(0xffd090, 0.8, { power: 0.8 });
      const bulge = points(Math.round(2500 * HALF), 71, (i, r) => ({ p: [gauss(r) * 0.06, gauss(r) * 0.06, gauss(r) * 0.03], c: "#ffe0b0", s: 0.02 }), "alpha = uA * 0.6;");
      const shot = new THREE.Group();
      shot.add(glow(0xa8ccff, 0.55, { rays: 0.3 }), points(Math.round(1800 * HALF), 73, (i, r) => ({ p: [gauss(r) * 0.075, gauss(r) * 0.075, gauss(r) * 0.05], c: r() < 0.5 ? "#bcd8ff" : "#ffffff", s: 0.022 }), "alpha = 0.7;"));
      const flash = glow(0xfff0d8, 2.4);
      plane.add(stars, dust, nebulae, bulge, core, shot, flash);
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
        const bright = lerp(1, u > 0.94 ? (1 - u) / 0.06 : smooth(u, 0, 0.04), m);
        set(stars, "uB", bright);
        set(dust, "uA", front);
        set(dust, "uB", bright);
        set(nebulae, "uA", front);
        set(nebulae, "uB", bright * lerp(1, smooth(run, 0.15, 0.6), m));
        set(bulge, "uA", 1);
        // the intruder: falls through the middle, and today has flown off
        const fall = lerp(1, (u - hit) / 0.4, m);
        shot.position.set(lerp(1.5, 0.1 + fall * 0.5, m), lerp(-0.55, fall * -0.25, m), lerp(0, fall * -1.3, m));
        shot.visible = m > 0.5 ? fall < 1.2 : false;
        set(flash, "uPower", m * Math.exp(-Math.pow((u - hit) * 16, 2)) * 1.3);
        plane.rotation.z = 0.3 + now * 0.02;
        return m > 0.5 ? (u < 0.4 ? 2 : 3) : stepAt(Math.max(0, t) % 14, [7, 14]);
      };
    },
  });

  // ---------------------------------------------------------------- 5. Kepler-16b: a planet with two suns

  const kepler16 = scene({
    name: "kepler16", second: "kepler16sunset", noteKey: "kepler16Note",
    note: ["Artist's picture: sizes, distances and speeds are not to scale.", "Künstlerische Darstellung: Größen, Abstände und Tempo sind nicht maßstäblich.", "想像図:大きさ、距離、速さは正しくありません。", "Художествено изображение: размерите, разстоянията и скоростите не са в мащаб."],
    label: { name: ["Kepler-16 b", "Kepler-16 b", "ケプラー16b", "Kepler-16 b"], ly: 245 },
    place: far(289.07, 51.76, 245), angle: [19, 23],
    captions: [
      ["One planet, two suns", "Ein Planet, zwei Sonnen", "1つの惑星、2つの太陽", "Една планета, две слънца"],
      ["It circles both of them in 229 days", "Er umkreist beide in 229 Tagen", "229日で2つの星を回ります", "Обикаля и двете за 229 дни"],
      ["There, two suns set every evening", "Dort gehen abends zwei Sonnen unter", "そこでは毎夕2つの太陽が沈みます", "Там всяка вечер залязват две слънца"],
    ],
    make(root) {
      const system = new THREE.Group();
      system.rotation.x = 0.42;
      const orange = kit.sunBall({ hot: 0xffe0a0, mid: 0xff9a30, cool: 0xb04008, cells: 6, spots: 0 });
      const red = kit.sunBall({ hot: 0xffa070, mid: 0xe8401c, cool: 0x70100a, cells: 7, spots: 0 });
      orange.scale.setScalar(0.2);
      red.scale.setScalar(0.12);
      orange.add(glow(0xffa840, 4.2, { rays: 0.35 }));
      red.add(glow(0xff5030, 4.2, { rays: 0.3 }));
      const world = new THREE.Group();
      const body = surface(ball(0.13), `vec3 q = normalize(vP); ${MU}
        vec3 warp = vec3(fbm(q * 5.0), fbm(q * 5.0 + 5.2), fbm(q * 5.0 + 9.1)) - 0.5;
        float band = fbm(vec3(q.y * 9.0 + warp.y * 2.2, warp.x * 1.5, warp.z * 1.5));
        float fine = noise(vec3(q.x * 9.0 + warp.x * 8.0, q.y * 46.0 + warp.y * 9.0, q.z * 9.0));
        float spot = 1.0 - smoothstep(0.1, 0.24, length((q - normalize(vec3(0.5, -0.32, 0.8))) * vec3(0.75, 1.6, 0.75)) + warp.x * 0.12);
        vec3 sun = normalize((viewMatrix * vec4(-uFrom, 0.0)).xyz); float day = smoothstep(-0.2, 0.5, dot(normalize(vN), sun));
        vec3 c = mix(vec3(0.24, 0.12, 0.1), vec3(0.72, 0.46, 0.28), smoothstep(0.32, 0.52, band));
        c = mix(c, vec3(0.98, 0.87, 0.66), smoothstep(0.52, 0.7, band));
        c = mix(c, vec3(0.45, 0.5, 0.62), smoothstep(0.55, 0.95, abs(q.y)));
        c *= 0.82 + 0.36 * fine;
        c = mix(c, vec3(0.75, 0.25, 0.12) * (0.8 + 0.4 * fine), spot);
        gl_FragColor = vec4(c * (0.1 + 1.1 * day) * (0.45 + 0.55 * mu) + vec3(0.9, 0.65, 0.45) * pow(1.0 - mu, 3.0) * day * 0.6, 1.0);`, { uFrom: { value: V(1, 0, 0) } });
      world.add(body, rim(0.139, 0xffd0a0, 0.45));
      const track = (rad) => line(Array.from({ length: 129 }, (_, i) => V(Math.cos((i / 128) * TAU) * rad, 0, Math.sin((i / 128) * TAU) * rad)), 0x8a7ac0, 0.55);
      system.add(orange, red, world, track(0.95));
      // the second view: above the clouds of the planet, both suns sinking
      const view = new THREE.Group();
      const clouds = `
        float h(vec3 q) {
          vec3 w = vec3(fbm(q * vec3(5.0, 14.0, 5.0) + uTime * 0.012), fbm(q * vec3(5.0, 14.0, 5.0) + 7.0), 0.0) - 0.5;
          return fbm(vec3(q.x * 9.0 + w.x * 3.0 + uTime * 0.02, q.y * 40.0 + w.y * 4.0, q.z * 9.0 + w.x * 2.0)) * 0.72 + noise(vec3(q.x * 60.0, q.y * 150.0, q.z * 60.0)) * 0.12 + fbm(q * 28.0 + w * 2.0) * 0.28;
        }`;
      const deck = surface(ball(3), `vec3 q = normalize(vP); ${MU}
        float n = h(q), toSun = h(q + vec3(0.0, 0.006, -0.012)) - n;
        float gx = q.x * 2.2; float glowing = exp(-gx * gx) * smoothstep(0.75, 1.0, q.y);
        vec3 c = mix(vec3(0.035, 0.018, 0.05), vec3(0.34, 0.14, 0.12), smoothstep(0.36, 0.55, n));
        c = mix(c, vec3(0.8, 0.45, 0.24), smoothstep(0.55, 0.72, n));
        c = mix(c, vec3(1.0, 0.78, 0.5), smoothstep(0.72, 0.85, n));
        float edge = clamp(-toSun * 11.0, 0.0, 1.0);
        float shade = clamp(toSun * 9.0, 0.0, 0.7);
        c = c * (1.0 - shade) * (0.5 + 0.8 * glowing) + vec3(1.0, 0.55, 0.22) * edge * (0.2 + 1.1 * glowing);
        c = mix(c, vec3(0.85, 0.38, 0.28), pow(1.0 - mu, 3.0) * 0.75);
        gl_FragColor = vec4(c * uA + vec3(1.0, 0.45, 0.2) * pow(1.0 - mu, 7.0) * uA, 1.0);`, {}, { transparent: false });
      deck.material.fragmentShader = deck.material.fragmentShader.replace("void main()", clouds + " void main()");
      // towers of cloud standing out of the deck towards the horizon, lit from behind, and thin haze between them
      const towers = points(Math.round(2600 * HALF), 85, (i, r) => {
        const k = Math.floor(i / 130), seed = mulberry(300 + k), cx = (seed() - 0.5) * 2.6, cz = -0.2 - seed() * 1.3, tall = 0.04 + seed() * 0.13;
        const up = r(), wide = (0.09 + seed() * 0.07) * (1 - up * 0.65);
        const x = cx + gauss(r) * wide * 0.6, z = cz + gauss(r) * 0.04;
        return { p: [x, -3.05 + Math.sqrt(Math.max(0, 9 - x * x - (z + 0.3) * (z + 0.3))) + up * tall, z], c: up > 0.65 ? "#ff9a60" : "#6a2c34", s: 0.05 + r() * 0.05, a: [r(), r(), r(), r()] };
      }, "p.x += sin(uTime * 0.2 + a.x * 6.0) * 0.012; alpha = uA * (0.07 + 0.09 * a.y);");
      deck.position.set(0, -3.05, -0.3); // high enough to hide the field of the Kepler stars below the suns
      const air = rim(3.09, 0xff8040, 0.55);
      air.position.copy(deck.position);
      const low = glow(0xffa040, 1.5, { rays: 0.45 }), small = glow(0xff4a24, 0.85, { rays: 0.3 });
            view.add(deck, air, towers, low, small);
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
        set(towers, "uA", smooth(m, 0.5, 1));
        return m >= 0.5 ? 2 : stepAt(Math.max(0, t) % 14, [7, 14]);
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
      const sun = kit.sunBall({ hot: 0xfff6d8, mid: 0xffc040, cool: 0xd06808, cells: 9, spots: 0 });
      sun.scale.setScalar(1.5);
      sun.position.set(-2.1, 0.6, -2.2);
      const shine = glow(0xffb040, 6.5, { rays: 0.25, power: 0.8 });
      shine.position.copy(sun.position);
      const world = new THREE.Group();
      const rock = surface(ball(0.72), `vec3 q = normalize(vP); ${MU}
        vec3 warp = vec3(fbm(q * 4.0), fbm(q * 4.0 + 5.2), fbm(q * 4.0 + 9.1)) - 0.5;
        // the crust breaks into plates: the seams lie where the two nearest of scattered points are equally near
        vec3 x = q * 5.5 + warp * 2.2, i0 = floor(x), f = fract(x); vec2 d = vec2(8.0); float id = 0.0;
        for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int e = -1; e <= 1; e++) {
          vec3 g = vec3(float(a), float(b), float(e)); vec3 cell = i0 + g;
          vec3 h = fract(sin(vec3(dot(cell, vec3(127.1, 311.7, 74.7)), dot(cell, vec3(269.5, 183.3, 246.1)), dot(cell, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
          vec3 r = g + 0.15 + 0.7 * h - f; float l = length(r);
          if (l < d.x) { d.y = d.x; d.x = l; id = h.x; } else if (l < d.y) d.y = l;
        }
        float seam = d.y - d.x;
        float side = dot(normalize(vN), uSun);
        float day = smoothstep(-0.35, 0.85, side);
        float relief = fbm(q * 14.0 + warp), fine = noise(q * 55.0), tiny = noise(q * 140.0);
        float bump = fbm(q * 14.0 + warp + uSun.xyz * 0.12) - relief;
        float sea = smoothstep(0.5, 0.58, fbm(q * 2.4 + 7.0) + day * 0.22 - 0.1);
        float flow = fbm(q * 9.0 + warp * 3.0 + vec3(uTime * 0.07, 0.0, uTime * 0.05));
        vec3 crust = mix(vec3(0.045, 0.032, 0.03), vec3(0.17, 0.12, 0.1), relief * relief * 1.6) * (0.55 + 0.6 * fine + 0.35 * tiny) * (0.6 + 0.8 * id);
        crust *= (0.35 + 1.5 * day) * clamp(1.0 - bump * 5.0, 0.45, 1.7);
        float width = 0.035 + 0.09 * day * smoothstep(0.35, 0.7, flow);
        float crack = 1.0 - smoothstep(0.0, width, seam);
        float heat = exp(-seam / (width * 2.6));
        crust += vec3(0.5, 0.09, 0.01) * heat * (0.25 + 0.6 * day);
        vec3 molten = mix(vec3(0.75, 0.1, 0.005), vec3(1.0, 0.55, 0.06), smoothstep(0.35, 0.65, flow));
        molten = mix(molten, vec3(1.0, 0.9, 0.5), smoothstep(0.62, 0.8, flow) + crack * 0.35);
        vec3 c = mix(crust, molten * (0.7 + 0.55 * day), clamp(crack * (0.6 + 0.6 * flow), 0.0, 1.0));
        float skin = smoothstep(0.52, 0.66, fbm(q * 18.0 + warp * 4.0 - vec3(uTime * 0.03)));
        vec3 lake = mix(molten, crust * 0.6, skin * 0.85) * (0.65 + 0.6 * day);
        c = mix(c, lake, sea);
        c += vec3(1.0, 0.4, 0.1) * pow(1.0 - mu, 3.0) * day * 0.5;
        gl_FragColor = vec4(c * (0.6 + 0.4 * mu), 1.0);`, { uSun: { value: V(-1, 0.3, 0.5).normalize() } });
      const air = rim(0.77, 0xff8a50, 0.85);
      const thick = rim(0.95, 0xc0a0ff, 0);
      // gas bubbling up out of the molten rock
      const gas = points(Math.round(16000 * HALF), 79, (i, r) => ({ p: onBall(r), c: r() < 0.45 ? "#c8a8ff" : r() < 0.5 ? "#ffb080" : "#f0e8ff", s: 0.012, a: [r(), r(), r(), r()] }),
        `float life = fract(a.x + uTime * (0.05 + a.y * 0.07));
         p *= 0.73 + life * (0.1 + 0.3 * a.z * a.z);
         float sw = uTime * 0.6 + a.w * 20.0;
         p += 0.07 * vec3(sin(sw + p.y * 9.0), cos(sw * 1.3 + p.z * 9.0), sin(sw * 0.7 + p.x * 9.0)) * life;
         p.x += life * life * 0.14;
         col = mix(vec3(1.0, 0.55, 0.2), col, smoothstep(0.0, 0.5, life));
         alpha = uA * sin(life * 3.14159) * (0.25 + 0.6 * a.z); sz = 0.006 + 0.014 * a.w * a.w + 0.008 * life;`);
      // a long tail of thin gas and fine dust blown away from the star, in uneven streamers
      const tail = points(Math.round(11000 * HALF), 83, (i, r) => ({ p: [0, 0, 0], c: r() < 0.6 ? "#ff9a60" : "#ffd0a0", s: 0.01, a: [r(), r(), r(), r()] }),
        `float life = fract(a.x + uTime * (0.07 + 0.05 * a.w)); vec3 dir = normalize(vec3(1.0, -0.25, -0.2));
         float ang = a.y * 6.2832, rad = sqrt(a.z) * (0.6 + life * 0.45);
         vec3 across = vec3(0.0, cos(ang), sin(ang));
         p = dir * (0.35 + life * 2.2) + across * rad;
         p.y += sin(life * 9.0 + a.y * 25.0 - uTime) * 0.08 * life;
         alpha = (1.0 - life) * smoothstep(0.0, 0.2, life) * (0.2 + 0.5 * pow(a.w, 3.0)); sz = 0.007 + 0.016 * a.w * a.w * a.w;`);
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
    const g = new THREE.Group();
    const L = (lat * DEG).toFixed(4), R = radius.toFixed(4), H = (height / radius).toFixed(4);
    const sheet = (seed, reach) => surface(new THREE.CylinderGeometry(1, 1, 1, 240, 10, true), `
      float a = atan(vP.x, vP.z); float up = vUv.y;
      vec2 c2 = vec2(cos(a), sin(a));
      float ray = noise(vec3(c2 * 48.0, uTime * 1.1 + ${seed}.0)); float wide = noise(vec3(c2 * 6.0, uTime * 0.35 + ${seed}.0));
      float fold = fbm(vec3(c2 * 14.0, uTime * 0.5));
      float light = smoothstep(0.0, 0.07, up) * pow(clamp(1.0 - up, 0.0, 1.0), 2.2) * (0.08 + 2.2 * ray * ray * ray + 0.4 * fold) * smoothstep(0.2, 0.75, wide);
      vec3 c = mix(uColor, vec3(0.62, 0.3, 1.0), smoothstep(0.15, 0.85, up));
      c = mix(c, vec3(0.9, 1.0, 0.95), (1.0 - smoothstep(0.0, 0.16, up)) * 0.55);
      gl_FragColor = vec4(c * light * 3.4 * uA, 1.0);`, { uColor: { value: new THREE.Color(color) } }, SHELL, `
      float a = atan(position.x, position.z); float up = position.y + 0.5;
      vec2 c2 = vec2(cos(a), sin(a));
      float wave = (noise(vec3(c2 * 3.0, uTime * 0.12 + ${seed}.0)) - 0.5) * 0.2 + sin(a * 9.0 + uTime * 0.6 + ${seed}.0) * 0.018 + (noise(vec3(c2 * 16.0, uTime * 0.3)) - 0.5) * 0.05;
      float lat = ${L} + wave + ${reach};
      float r = ${R} * (1.0 + up * ${H} * (0.55 + 0.9 * noise(vec3(c2 * 9.0, uTime * 0.4 + ${seed}.0))));
      p = r * vec3(cos(lat) * sin(a), sin(lat), cos(lat) * cos(a));`);
    const sheets = [sheet(1, '0.0'), sheet(5, '(-0.06)')];
    const oval = surface(new THREE.SphereGeometry(radius * 1.006, 160, 96, 0, TAU, 0, (90 - lat) * DEG + 0.3), `
      vec3 d = normalize(vP); float a = atan(d.x, d.z); float lt = asin(clamp(d.y, -1.0, 1.0));
      vec2 c2 = vec2(cos(a), sin(a));
      float x = (lt - ${L} - (noise(vec3(c2 * 3.0, uTime * 0.12 + 1.0)) - 0.5) * 0.2) / 0.055;
      float n = fbm(d * 26.0 + vec3(uTime * 0.2));
      float cap = smoothstep(${L}, ${L} + 0.25, lt) * pow(noise(d * 17.0 + vec3(0.0, uTime * 0.3, 0.0)), 3.0);
      gl_FragColor = vec4(uColor * (exp(-x * x) * (0.3 + 1.8 * n * n) + cap * 0.7) * uA, 1.0);`, { uColor: { value: new THREE.Color(color) } }, ADD);
    g.add(oval, ...sheets);
    g.userData.parts = [oval, ...sheets];
    return g;
  };
  const lit = (crown, value) => crown.userData.parts.forEach((x) => set(x, "uA", value));

  const jupiteraurora = scene({
    name: "jupiteraurora", second: "jupiterpole", noteKey: "jupiterauroraNote",
    note: ["The real map of Jupiter. The aurora shines mostly in ultraviolet; here it is made visible.", "Die echte Jupiterkarte. Das Polarlicht leuchtet vor allem im Ultravioletten; hier ist es sichtbar gemacht.", "木星は実際の地図です。オーロラは主に紫外線で光るため、見えるように描いています。", "Истинска карта на Юпитер. Сиянието свети главно в ултравиолетово; тук е направено видимо."],
    label: { name: ["Jupiter: aurora", "Jupiter: Polarlicht", "木星のオーロラ", "Юпитер: полярно сияние"], where: ["at the poles", "an den Polen", "両極", "на полюсите"] },
    legend: [["#5fe0ff", "aurora: far bigger than the Earth", "Polarlicht: viel größer als die Erde", "オーロラ:地球よりずっと大きい", "сияние: много по-голямо от Земята"], ["#ffd766", "a moon and its line to the pole", "ein Mond und seine Spur zum Pol", "衛星と極へ続く流れ", "луна и следата ѝ до полюса"]],
    place: bodyPlace("Jupiter"), angle: [12.5, 17],
    captions: [
      ["Io: its volcanoes feed the aurora", "Io: Ihre Vulkane füttern das Polarlicht", "イオ:火山がオーロラの源", "Йо: вулканите ѝ захранват сиянието"],
      ["Europa leaves a spot of light too", "Europa hinterlässt auch einen Lichtfleck", "エウロパも光の点を残します", "Европа също оставя светло петно"],
      ["Ganymede, the largest moon", "Ganymed, der größte Mond", "最大の衛星ガニメデ", "Ганимед, най-голямата луна"],
      ["Callisto: its spot is very faint", "Kallisto: Ihr Fleck ist ganz schwach", "カリストの点はとてもかすかです", "Калисто: петното ѝ е съвсем слабо"],
    ],
    make(root) {
      const world = new THREE.Group();
      const body = planet(0.82, "textures/jupiter.jpg", [1.0, 0.3, 0.45], 0.05, 1.75);
      body.scale.y = 0.935;
      const caps = new THREE.Group();
      for (const side of [1, -1]) {
        const cap = new THREE.Group();
        cap.add(curtain(0.79, 62, 0.13, 0x30d0ff), curtain(0.79, 74, 0.08, 0x5080ff));
        if (side < 0) cap.rotation.x = Math.PI;
        cap.rotation.z = side * 0.09;
        caps.add(cap);
      }
      // the four big moons, one after the other: each with its real map, its orbit, its line of particles and its spot on the pole.
      // The farther the moon, the closer its spot lies to the pole. Sizes and distances are not to scale.
      const moons = [["textures/io.jpg", 0.1, 1.28, 55, 1, "#ffd766"], ["textures/europa.jpg", 0.092, 1.4, 59, 0.8, "#bfe4ff"], ["textures/ganymede.jpg", 0.13, 1.52, 63, 0.9, "#d8ffd0"], ["textures/callisto.jpg", 0.12, 1.64, 67, 0.32, "#ffc8a0"]].map(([file, size, dist, lat, strength, color]) => {
        const g = new THREE.Group();
        const ball0 = planet(size, file, [1.0, 0.3, 0.6], 0.16, 1.15);
        const foot = V(Math.cos(lat * DEG) * 0.832, Math.sin(lat * DEG) * 0.832 * 0.94, 0);
        const curve = new THREE.QuadraticBezierCurve3(V(dist, 0, 0), V(dist * 0.98, dist * 0.66, 0), foot);
        const path = line(curve.getPoints(60), color, 0.55);
        const stream = points(Math.round(1800 * HALF), 89, (i, r) => ({ p: [0, 0, 0], c: r() < 0.65 ? color : "#ffffff", s: 0.022, a: [r(), r(), r(), r()] }),
          `float u = fract(a.x + uTime * 0.25);
           p = mix(mix(uFrom, uMid, u), mix(uMid, uTo, u), u) + (vec3(a.y, a.z, a.w) - 0.5) * 0.04 * (1.0 - u * 0.7);
           alpha = smoothstep(0.0, 0.05, u) * (0.35 + 0.65 * u) * uA;`, { uFrom: { value: curve.v0 }, uMid: { value: curve.v1 }, uTo: { value: curve.v2 } });
        stream.material.vertexShader = "uniform vec3 uFrom, uMid, uTo;\n" + stream.material.vertexShader;
        const spot = glow(color, 0.34 * (0.5 + strength), { power: 1.6 * strength, rays: 0.3 });
        spot.position.copy(foot).multiplyScalar(1.04);
        const track = line(Array.from({ length: 129 }, (_, i) => V(Math.cos((i / 128) * TAU) * dist, 0, Math.sin((i / 128) * TAU) * dist)), color, 0.22);
        g.add(ball0, path, stream, spot, track);
        return { g, ball0, path, stream, spot, track, dist, strength };
      });
      world.add(body, rim(0.835, 0xffd8b0, 0.35), caps, ...moons.map((x) => x.g));
      root.add(world);
      return (m, t, now) => {
        const c = Math.max(0, t) % 24;
        const which = Math.floor(c / 6), part = (c % 6) / 6;
        const fade = smooth(part, 0, 0.12) * (1 - smooth(part, 0.9, 1));
        moons.forEach((x, i) => {
          x.g.visible = i === which;
          if (i !== which) return;
          // the moon comes round the front of the planet while it is shown
          x.g.rotation.y = -1.35 + part * 0.75 + i * 0.05;
          x.g.rotation.y *= 1;
          x.ball0.position.set(x.dist, 0, 0);
          x.ball0.rotation.y = now * 0.2;
          set(x.stream, "uA", fade);
          set(x.spot, "uPower", 1.6 * x.strength * fade * (0.8 + 0.3 * Math.sin(now * 5)));
          x.path.material.opacity = 0.55 * fade * x.strength;
          x.track.material.opacity = 0.25 * fade;
        });
        body.rotation.y = now * 0.09;
        caps.children.forEach((cap) => cap.children.forEach((crown) => lit(crown, smooth(t, 0.2, 3))));
        world.rotation.set(lerp(0.48, 1.0, m), 0, lerp(-0.12, 0, m));
        world.scale.setScalar(lerp(1, 1.12, m));
        return which;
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
      const sun = kit.sunBall({ hot: 0xfff0c0, mid: 0xffa028, cool: 0xb03c06, cells: 7, spots: 0 });
      sun.scale.setScalar(0.62);
      sun.position.copy(sunAt);
      const heat = glow(0xff9030, 1.8, { power: 0.55 });
      heat.position.copy(sunAt);
      // the great group of sunspots that Carrington drew, turned to the Earth: dark cores in lighter rims
      const group = surface(ball(0.623), "vec3 d = normalize(vP); float g = 0.0, core = 0.0; vec3 at[4]; at[0] = vec3(0.3, -0.42, 0.86); at[1] = vec3(0.46, -0.36, 0.81); at[2] = vec3(0.52, -0.48, 0.7); at[3] = vec3(0.18, -0.3, 0.94); for (int i = 0; i < 4; i++) { float size = i == 0 ? 0.13 : i == 1 ? 0.085 : 0.055; float r = length(d - normalize(at[i])) / size + (noise(d * 38.0) - 0.5) * 0.7; g = max(g, 1.0 - smoothstep(0.75, 1.0, r)); core = max(core, 1.0 - smoothstep(0.34, 0.52, r)); } float thread = noise(d * 90.0); gl_FragColor = vec4(mix(vec3(0.55, 0.2, 0.02) * (0.6 + 0.8 * thread), vec3(0.07, 0.02, 0.0), core), g * 0.94);", {}, { transparent: true, depthWrite: false });
      group.position.copy(sunAt);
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
        g.add(curtain(0.303, 62, 0.075, 0x40ff90), curtain(0.303, 46, 0.055, 0xff4060));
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
      storm.add(heat, sun, group, cloud, flash, home);
      root.add(storm);
      return (m, t, now) => {
        const u = cycle(t, 12);
        const go = u * 1.9 - 0.15;
        const hit = smooth(go, 0.82, 1.0) * (1 - smooth(u, 0.85, 1));
        set(flash, "uPower", (1 - m) * Math.exp(-Math.pow((u - 0.08) * 18, 2)) * 1.3);
        set(cloud, "uA", lerp(go, ((now * 0.25) % 1) * 1.25, m));
        const shine = lerp(0.12 + hit * 1.2, 1.15, m);
        crowns.forEach((g) => g.children.forEach((crown, i) => lit(crown, i ? shine * lerp(hit * 0.7, 0.9, m) : shine)));
        // the second view: the Earth alone and near, the aurora reaching far south
        field.scale.set(lerp(1, 0.86, hit), 1, 1);
        globe.rotation.y = 4.2 + now * 0.08;
        sun.rotation.y = now * 0.07;
        home.position.copy(earthAt).lerp(V(0, 0, 0.3), m);
        root.scale.setScalar(1);
        home.scale.setScalar(lerp(1, 2.7, m));
        sun.visible = heat.visible = cloud.visible = group.visible = m < 0.5;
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
    captions: [
      ["The largest telescope in space", "Das größte Teleskop im All", "宇宙最大の望遠鏡", "Най-големият телескоп в космоса"],
      ["18 mirrors with a breath of gold, 6.5 m", "18 hauchdünn vergoldete Spiegel, 6,5 m", "金を薄く塗った18枚の鏡、直径6.5 m", "18 огледала с тънък слой злато, 6,5 м"],
      ["Power, radio and engines: on the warm side", "Strom, Funk und Antrieb: auf der warmen Seite", "電力・通信・推進は暖かい側に", "Ток, радио и двигатели: от топлата страна"],
      ["Five layers of foil, as big as a tennis court", "Fünf Folien, so groß wie ein Tennisplatz", "テニスコート大の5層の膜", "Пет слоя фолио, колкото тенис корт"],
    ],
    make(root) {
      const craft = new THREE.Group();
      // gold as a metal: it mirrors its surroundings (a dark sky, the bright Sun, soft light from the foil below), tinted yellow
      const gold = `vec3 n = normalize(vN), v = normalize(vV);
        n = normalize(n + 0.014 * (vec3(noise(vP * 55.0), noise(vP * 55.0 + 9.0), noise(vP * 55.0 + 17.0)) - 0.5));
        vec3 r = reflect(-v, n);
        float mu = clamp(dot(n, v), 0.0, 1.0);
        vec3 env = mix(vec3(0.12, 0.09, 0.1), vec3(0.45, 0.5, 0.62), smoothstep(-0.5, 0.8, r.y));
        env += vec3(0.75, 0.55, 0.75) * smoothstep(0.1, -0.7, r.y) * 0.7;
        env += vec3(1.3, 1.2, 1.0) * smoothstep(0.82, 0.97, dot(r, normalize(vec3(0.45, 0.55, 0.7))));
        env += vec3(0.7, 0.75, 0.9) * smoothstep(0.75, 0.99, dot(r, normalize(vec3(-0.75, 0.15, 0.65))));
        env += vec3(0.5) * smoothstep(0.5, 0.75, fbm(r * 4.0 + 2.0)) * smoothstep(-0.2, 0.6, r.y);
        float sw = (vP.x + vP.y * 0.6 + uB - mod(uTime * 0.45, 5.0) + 2.5) * 6.0; float sweep = exp(-sw * sw);
        vec3 f0 = vec3(1.0, 0.72, 0.27);
        vec3 c = f0 * env * 0.95 + f0 * 0.16 + vec3(1.0, 0.92, 0.7) * sweep * 0.22 + vec3(1.0, 0.85, 0.55) * pow(1.0 - mu, 4.0) * 0.5;
        gl_FragColor = vec4(c, 1.0);`;
      // the gold blankets that wrap the machines: crumpled foil
      const foil = `vec3 n = normalize(vN), v = normalize(vV); float mu = clamp(abs(dot(n, v)), 0.0, 1.0);
        float crease = noise(vP * 38.0) * 0.6 + noise(vP * 90.0) * 0.4;
        float shine = pow(clamp(noise(vP * 24.0 + reflect(-v, n) * 2.0), 0.0, 1.0), 4.0);
        gl_FragColor = vec4(vec3(0.75, 0.5, 0.16) * (0.25 + 0.75 * crease) * (0.5 + 0.6 * mu) + vec3(1.0, 0.85, 0.5) * shine * 1.3, 1.0);`;
      // 18 hexagons in two rings round the empty middle
      const size = 0.165, mirrors = new THREE.Group(), wings = [new THREE.Group(), new THREE.Group()];
      const hex = new THREE.CylinderGeometry(size * 0.965, size * 0.965, 0.03, 6).rotateX(Math.PI / 2);
      for (let q = -2; q <= 2; q++) {
        for (let r = -2; r <= 2; r++) {
          if (Math.abs(q + r) > 2 || (!q && !r)) continue;
          const x = size * 1.5 * q, y = size * Math.sqrt(3) * (r + q / 2);
          const seg = surface(hex, gold, {}, { transparent: false });
          set(seg, "uB", x * 0.9 + y * 0.5);
          seg.add(new THREE.LineSegments(new THREE.EdgesGeometry(hex, 30), new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.55 })));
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
          vec2 q = vec2(vP.x, vP.z) * 7.0 + uLayer * 3.0;
          float crease = 1.0 - abs(noise(vec3(q.x * 1.6 + q.y, q.y * 0.45, uLayer)) - 0.5) * 2.0;
          float facet = noise(vec3(q * 0.9, uLayer + 4.0));
          float seam = smoothstep(0.985, 1.0, cos(vP.x * 16.0)) + smoothstep(0.985, 1.0, cos(vP.z * 13.0));
          vec3 c = mix(vec3(0.16, 0.1, 0.24), vec3(0.72, 0.56, 0.78), smoothstep(0.25, 0.75, facet)) + vec3(1.0, 0.9, 0.95) * pow(crease, 9.0) * 0.5 + vec3(0.9, 0.75, 1.0) * seam * 0.3;
          float sheen = exp(-pow((vP.x * 0.7 + vP.z - 0.3 + 0.25 * sin(uTime * 0.4)) * 2.2, 2.0));
          c = (c + vec3(0.85, 0.7, 0.9) * sheen * 0.35) * (0.55 + 0.45 * mu) * (1.0 - uLayer * 0.08);
          gl_FragColor = vec4(c, 1.0);`, { uLayer: { value: i } }, { side: THREE.DoubleSide });
        layer.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(kite.getPoints().map((p) => V(p.x, 0, -p.y))), new THREE.LineBasicMaterial({ color: 0xffd8ff })));
        layer.position.y = -0.52 - i * 0.075;
        craft.add(layer);
        return layer;
      });
      // behind the mirror: the black frame of struts that holds the segments
      const truss = [];
      const nodes = [];
      for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2 && Math.abs(q) < 2) nodes.push(V(size * 1.5 * q, 0.3 + size * Math.sqrt(3) * (r + q / 2), -0.06));
      nodes.forEach((p, i) => nodes.forEach((q, j) => j > i && p.distanceTo(q) < size * 1.9 && truss.push(p, q, p, p.clone().add(V(0, 0, -0.1)), p.clone().add(V(0, 0, -0.1)), q.clone().add(V(0, 0, -0.1)))));
      craft.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(truss), new THREE.LineBasicMaterial({ color: 0x6a6a78 })));
      // the black snout in the middle of the mirror: the third and fourth mirrors sit inside
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.26, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x17171c }));
      snout.position.set(0, 0.3, 0.1);
      snout.add(new THREE.LineSegments(new THREE.EdgesGeometry(snout.geometry), new THREE.LineBasicMaterial({ color: 0x77778a })));
      craft.add(snout);
      // the rim round the small mirror
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.012, 8, 32), new THREE.MeshBasicMaterial({ color: 0x1b1b22 }));
      collar.position.copy(tip);
      craft.add(collar);
      // the two long beams that carry the folded shield, fore and aft, the two booms that pull it out to the sides, and the flap at the back
      for (const s of [1, -1]) {
        craft.add(rod(V(0, -0.52, 0.02), V(0, -0.56, s * 0.8), 0.022), rod(V(0, -0.66, 0), V(s * 1.23, -0.64, 0), 0.012));
        for (const x of [-0.5, 0.5]) craft.add(rod(V(0, -0.86, s * 0.1), V(x, -0.82, s * 0.5), 0.004));
      }
      const flap = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22).rotateX(-Math.PI / 2.4), new THREE.MeshBasicMaterial({ color: 0x9a86b0, side: THREE.DoubleSide }));
      flap.position.set(0, -0.8, -0.94);
      craft.add(flap);
      // under the shield, on the side of the Sun: the machine box in gold foil, solar cells, radio dish, small engines and star cameras
      const bus = surface(new THREE.BoxGeometry(0.4, 0.2, 0.36), foil, {}, { transparent: false });
      bus.position.y = -0.96;
      bus.add(new THREE.LineSegments(new THREE.EdgesGeometry(bus.geometry), new THREE.LineBasicMaterial({ color: 0x4a3410 })));
      const cells = surface(new THREE.BoxGeometry(0.3, 0.012, 0.9), `vec2 g = vec2(vP.x, vP.z) * vec2(30.0, 22.0); float line = max(step(0.92, fract(g.x)), step(0.92, fract(g.y)));
        float frame = step(0.93, fract(vP.z * 5.6 + 0.5)); float mu = abs(dot(normalize(vN), normalize(vV)));
        vec3 c = mix(vec3(0.015, 0.03, 0.14), vec3(0.1, 0.22, 0.6), pow(1.0 - mu, 2.0) + noise(vec3(floor(g), 1.0)) * 0.25);
        gl_FragColor = vec4(mix(c + line * 0.22, vec3(0.62, 0.62, 0.68), frame), 1.0);`, {}, { transparent: false });
      cells.position.set(0, -1.14, -0.62);
      cells.rotation.x = -0.45;
      const dish = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 12, 0, TAU, 0, 0.75), new THREE.MeshBasicMaterial({ color: 0xb9bcc6, side: THREE.DoubleSide }));
      dish.position.set(0, -1.34, 0.18);
      dish.add(new THREE.LineSegments(new THREE.EdgesGeometry(dish.geometry, 8), new THREE.LineBasicMaterial({ color: 0x55586a })));
      craft.add(bus, cells, dish, rod(V(0, -1.06, 0.1), V(0, -1.17, 0.18), 0.012), rod(V(0, -1.17, 0.18), V(0, -1.27, 0.18), 0.006));
      for (const [x, z] of [[0.21, 0.19], [-0.21, 0.19], [0.21, -0.19], [-0.21, -0.19]]) {
        const jet = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x8a8d99, side: THREE.DoubleSide }));
        jet.position.set(x, -1.06, z);
        const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.08, 12), new THREE.MeshBasicMaterial({ color: 0x202028 }));
        eye.position.set(x * 0.55, -1.08, z * 1.05);
        eye.rotation.x = z > 0 ? 0.9 : -0.9;
        craft.add(jet, eye);
      }
      craft.position.y = 0.05;
      const shine = glow(0xffc060, 1.7, { power: 0.08 });
      shine.position.y = 0.3;
      root.add(shine, craft);
      return (m, t, now) => {
        // one tour of 26 seconds: all of it, close to the mirror, from below to the machines, along the shield. Second view: folding.
        const open = lerp(1, smooth(0.5 - 0.5 * Math.cos(now * 0.55), 0.15, 0.85), m);
        wings.forEach((w, i) => (w.rotation.y = (i ? 1 : -1) * (1 - open) * 1.75));
        shield.forEach((layer, i) => (layer.scale.set(lerp(0.35, 1, open), 1, 1), (layer.position.y = -0.52 - i * lerp(0.016, 0.075, open))));
        const c = Math.max(0, t) % 26;
        const to = (from, till) => smooth(c, from, from + 2.5) * (1 - smooth(c, till, till + 2.5));
        const mirror = (1 - m) * to(5, 10.5), under = (1 - m) * to(12, 17), side = (1 - m) * to(18.5, 23);
        const scale = 1 + 0.85 * mirror + 0.45 * under + 0.2 * side;
        craft.scale.setScalar(scale);
        craft.position.set(0, 0.05 - 0.3 * scale * mirror + 0.75 * under + 0.45 * side, 0);
        craft.rotation.set(0.12 - 0.7 * under + 0.2 * side, -0.45 + 0.55 * Math.sin(now * 0.22) * (1 - mirror * 0.7) + 1.1 * under * 0.6 - 0.7 * side, 0);
        shine.visible = mirror < 0.3 && under < 0.3;
        return m > 0.5 ? 3 : stepAt(c, [6, 12.5, 19, 26]);
      };
    },
  });

  // ---------------------------------------------------------------- 10. the golden record of the two Voyagers

  const record = scene({
    name: "record", second: "recordplay", noteKey: "recordNote",
    note: ["A model: the lines on the label are only an impression of the real cover drawing.", "Ein Modell: Die Linien sind der echten Zeichnung auf der Hülle nur nachempfunden.", "模型です。線は実物のカバーの図をまねたものです。", "Модел: линиите само наподобяват истинската рисунка върху капака."],
    label: { name: ["Golden record", "Goldene Platte", "ゴールデンレコード", "Златната плоча"], where: ["Voyager", "Voyager", "ボイジャー", "Вояджър"] },
    place: outPlace, angle: [12.5, 17],
    captions: [
      ["Voyager: launched in 1977", "Voyager: gestartet 1977", "ボイジャー:1977年打ち上げ", "Вояджър: изстрелян през 1977 г."],
      ["The golden record rides on its side", "Die goldene Platte sitzt außen dran", "金色のレコードは側面にあります", "Златната плоча е отстрани"],
      ["Sounds and pictures of the Earth", "Töne und Bilder von der Erde", "地球の音と画像", "Звуци и образи от Земята"],
      ["Both probes are leaving the Sun for ever", "Beide Sonden verlassen die Sonne für immer", "2機は太陽から永遠に離れていきます", "Двете сонди напускат Слънцето завинаги"],
      ["In 40,000 years: Voyager 1 near star Gliese 445", "In 40.000 Jahren: Voyager 1 bei Stern Gliese 445", "4万年後:ボイジャー1号は恒星グリーゼ445の近く", "След 40 000 г.: Вояджър 1 край Глизе 445"],
      ["Voyager 2 then passes the star Ross 248", "Voyager 2 zieht dann an Ross 248 vorbei", "2号は恒星ロス248のそばを通ります", "Вояджър 2 минава край Рос 248"],
    ],
    make(root) {
      // ---- the probe itself, after NASA's drawings: the white 3.7 m dish, the ten-sided body in black blankets, the long thin boom of the
      // magnetometer, the boom with the three nuclear batteries, the arm with the cameras, two whip antennas; the record on the body
      const probe = new THREE.Group();
      const metal = (tone, rough = 0.5) => new THREE.ShaderMaterial({
        uniforms: { uTone: { value: new THREE.Color(tone) }, uRough: { value: rough } },
        vertexShader: `varying vec3 vP, vN, vV; void main() { vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 uTone; uniform float uRough; varying vec3 vP, vN, vV;
          float h(vec3 p) { return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.71))) * 43758.55); }
          void main() {
            vec3 n = normalize(vN), v = normalize(vV); if (dot(n, v) < 0.0) n = -n;
            vec3 sun = normalize(vec3(0.6, 0.5, 0.65));
            float d = max(dot(n, sun), 0.0), s = pow(max(dot(reflect(-sun, n), v), 0.0), mix(60.0, 8.0, uRough));
            float grain = 1.0 + (h(vP * 90.0) - 0.5) * 0.18 * uRough;
            gl_FragColor = vec4(uTone * (0.2 + 0.85 * d) * grain + vec3(0.9, 0.92, 1.0) * s * (1.0 - uRough * 0.6) * 0.8 + vec3(0.25, 0.35, 0.55) * pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.5, 1.0);
          }`,
        side: THREE.DoubleSide,
      });
      const white = metal(0xe6e4dc, 0.75), black = metal(0x22232a, 0.8), grey = metal(0x9498a4, 0.35), tan = metal(0xb08a40, 0.45);
      const part = (geometry, material, x = 0, y = 0, z = 0, edge) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        if (edge !== undefined) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 20), new THREE.LineBasicMaterial({ color: edge })));
        probe.add(mesh);
        return mesh;
      };
      const strut = (a, b, radius, material = grey) => {
        const mesh = part(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 8), material);
        mesh.position.copy(a).lerp(b, 0.5);
        mesh.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
        return mesh;
      };
      // the dish, a bowl open to the back (it looks at the Earth), with rings and ribs, and the small mirror on three legs
      const bowl = Array.from({ length: 24 }, (_, i) => new THREE.Vector2((i / 23) * 0.62, Math.pow(i / 23, 2) * 0.17));
      const dish = part(new THREE.LatheGeometry(bowl, 72), white, 0, 0.12, 0);
      for (const rad of [0.2, 0.41, 0.618]) dish.add(line(Array.from({ length: 97 }, (_, i) => V(Math.cos((i / 96) * TAU) * rad, Math.pow(rad / 0.62, 2) * 0.17 + 0.004, Math.sin((i / 96) * TAU) * rad)), 0x6a6c74, 0.7));
      for (let k = 0; k < 16; k++) dish.add(line(bowl.map((p) => V(Math.cos((k / 16) * TAU) * p.x, p.y + 0.004, Math.sin((k / 16) * TAU) * p.x)), 0x6a6c74, 0.4));
      part(new THREE.CylinderGeometry(0.075, 0.095, 0.03, 32), white, 0, 0.5, 0, 0x555560);
      for (let k = 0; k < 3; k++) strut(V(Math.cos((k / 3) * TAU) * 0.5, 0.23, Math.sin((k / 3) * TAU) * 0.5), V(Math.cos((k / 3) * TAU) * 0.06, 0.5, Math.sin((k / 3) * TAU) * 0.06), 0.006);
      // the body: ten sides
      part(new THREE.CylinderGeometry(0.27, 0.27, 0.17, 10), black, 0, 0.02, 0, 0x8a7440);
      for (let k = 0; k < 10; k += 2) {
        const a = ((k + 0.5) / 10) * TAU;
        const hatch = part(new THREE.BoxGeometry(0.11, 0.11, 0.012), tan, Math.sin(a) * 0.258, 0.02, Math.cos(a) * 0.258, 0x3a2a08);
        hatch.rotation.y = a;
      }
      part(new THREE.SphereGeometry(0.11, 24, 16), tan, 0, -0.13, 0);
      for (let k = 0; k < 8; k++) strut(V(Math.cos((k / 8) * TAU) * 0.22, -0.07, Math.sin((k / 8) * TAU) * 0.22), V(Math.cos(((k + 0.5) / 8) * TAU) * 0.12, -0.3, Math.sin(((k + 0.5) / 8) * TAU) * 0.12), 0.006);
      // the magnetometer boom: a long thin lattice with two sensors
      const magEnd = V(-1.75, -0.55, -0.35), magRoot = V(-0.24, -0.02, -0.05);
      for (let s = 0; s < 3; s++) {
        const off = V(0, Math.cos((s / 3) * TAU) * 0.028, Math.sin((s / 3) * TAU) * 0.028);
        strut(magRoot.clone().add(off), magEnd.clone().add(off), 0.003);
      }
      const rungs = [];
      for (let i = 0; i <= 34; i++) for (let s = 0; s < 3; s++) rungs.push(magRoot.clone().lerp(magEnd, i / 34).add(V(0, Math.cos((s / 3) * TAU) * 0.028, Math.sin((s / 3) * TAU) * 0.028)), magRoot.clone().lerp(magEnd, (i + 0.5) / 34).add(V(0, Math.cos(((s + 1) / 3) * TAU) * 0.028, Math.sin(((s + 1) / 3) * TAU) * 0.028)));
      probe.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rungs), new THREE.LineBasicMaterial({ color: 0x9a9ca8 })));
      for (const u of [0.55, 1]) part(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 16), white, ...magRoot.clone().lerp(magEnd, u).toArray(), 0x555560);
      // the three nuclear batteries (they make the electricity so far from the Sun), with cooling fins
      const rtgDir = V(0.35, -0.72, -0.6).normalize();
      strut(V(0.15, -0.05, -0.15), V(0.15, -0.05, -0.15).addScaledVector(rtgDir, 0.45), 0.018);
      for (let i = 0; i < 3; i++) {
        const can = part(new THREE.CylinderGeometry(0.065, 0.065, 0.17, 24), black, ...V(0.15, -0.05, -0.15).addScaledVector(rtgDir, 0.55 + i * 0.19).toArray(), 0x70727e);
        can.quaternion.setFromUnitVectors(V(0, 1, 0), rtgDir);
        for (let f = 0; f < 6; f++) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.15, 0.004), grey);
          fin.rotation.y = (f / 6) * Math.PI;
          can.add(fin);
        }
      }
      // the arm with the two cameras and the other instruments
      strut(V(0.24, -0.02, 0.04), V(1.02, -0.2, 0.2), 0.02);
      part(new THREE.BoxGeometry(0.17, 0.13, 0.13), tan, 1.08, -0.21, 0.21, 0x3a2a08);
      for (const [dy, r, len] of [[0.04, 0.04, 0.2], [-0.04, 0.027, 0.13]]) {
        const lens = part(new THREE.CylinderGeometry(r, r, len, 24), black, 1.1, -0.21 + dy, 0.33, 0x8a8c98);
        lens.rotation.x = Math.PI / 2;
      }
      part(new THREE.CylinderGeometry(0.05, 0.035, 0.09, 20), grey, 0.82, -0.08, 0.2, 0x333340);
      part(new THREE.BoxGeometry(0.09, 0.06, 0.09), black, 0.62, -0.19, 0.12, 0x8a7440);
      // the two long whip antennas, at a right angle
      strut(V(-0.12, -0.08, 0.2), V(-1.05, -1.1, 0.7), 0.0045);
      strut(V(0.12, -0.08, 0.2), V(0.95, -1.15, 0.65), 0.0045);
      // the record in its gold cover, on the side of the body that looks at us
      const mounted = surface(new THREE.CircleGeometry(0.085, 64), "float r = length(vP.xy), a = atan(vP.y, vP.x); float sheen = pow(abs(cos(a - 0.7 + uTime * 0.6)), 10.0); vec3 c = vec3(1.0, 0.7, 0.22) * (0.6 + 0.25 * step(0.5, fract(r * 90.0)) + 0.7 * sheen); gl_FragColor = vec4(c, 1.0);", {}, { side: THREE.DoubleSide });
      mounted.position.set(0, 0.02, 0.285);
      const ringMark = glow(0xffd766, 0.42, { power: 0.6 });
      ringMark.position.set(0, 0.02, 0.3);
      probe.add(mounted, ringMark);

      // ---- where the two go: the Sun, the orbits of the outer planets, the two ways out and the stars they will come near
      const chart = new THREE.Group();
      const sol = glow(0xffd070, 0.55, { rays: 0.6 });
      chart.add(sol);
      for (const rad of [0.13, 0.2, 0.3, 0.4]) chart.add(line(Array.from({ length: 97 }, (_, i) => V(Math.cos((i / 96) * TAU) * rad, 0, Math.sin((i / 96) * TAU) * rad)), 0x5a6ab0, 0.45));
      const routes = [[[0.3, 0, 0.1], [0.45, 0.35, 0.2], [0.75, 1.15, -0.1], 0x7fd0ff, 0x9fd8ff], [[-0.28, 0, 0.14], [-0.5, -0.3, 0.3], [-0.8, -1.05, 0.1], 0xffb060, 0xffa070]].map(([a, mid, end, color, star]) => {
        const curve = new THREE.QuadraticBezierCurve3(V(...a), V(...mid), V(...end));
        const way = line([V(0, 0, 0), ...curve.getPoints(80)], color, 0.8);
        const dots = points(Math.round(700 * HALF), 111, (i, r) => ({ p: [0, 0, 0], c: "#ffffff", s: 0.02, a: [r(), r(), r(), r()] }),
          `float u = fract(a.x + uTime * 0.1); p = mix(mix(uFrom, uMid, u), mix(uMid, uTo, u), u); alpha = uA * (0.15 + 0.85 * pow(u, 3.0)); sz = 0.012 + 0.02 * a.w * u;`, { uFrom: { value: curve.v0 }, uMid: { value: curve.v1 }, uTo: { value: curve.v2 } });
        dots.material.vertexShader = "uniform vec3 uFrom, uMid, uTo;\n" + dots.material.vertexShader;
        const goal = glow(star, 0.5, { rays: 0.9, power: 0 });
        goal.position.set(end[0] * 1.14, end[1] * 1.14, end[2]);
        const ship = glow(0xffffff, 0.12, { power: 1.3 });
        chart.add(way, dots, goal, ship);
        return { curve, way, dots, goal, ship };
      });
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
      // the cover, with its drawings: the pulsar map, the record seen from above and the two states of hydrogen
      const cover = new THREE.Group();
      const plate = surface(new THREE.CircleGeometry(0.62, 128), `float r = length(vP.xy), a = atan(vP.y, vP.x);
        float brushed = noise(vec3(r * 140.0, 2.0, 1.0)) * 0.5 + noise(vec3(vP.xy * 25.0, 3.0)) * 0.5;
        float sheen = pow(abs(cos(a - 2.2 + uTime * 0.2)), 8.0);
        vec3 c = vec3(0.86, 0.6, 0.22) * (0.42 + 0.22 * brushed + 0.45 * sheen);
        c += vec3(1.0, 0.85, 0.5) * smoothstep(0.015, 0.0, abs(r - 0.6)) * 0.6;
        gl_FragColor = vec4(c, 1.0);`, {}, { side: THREE.DoubleSide });
      const ink = new THREE.LineBasicMaterial({ color: 0x2c1800 });
      const circle = (x, y, rad) => new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 64 }, (_, i) => V(x + Math.cos((i / 64) * TAU) * rad, y + Math.sin((i / 64) * TAU) * rad, 0.005))), ink);
      const drawn = new THREE.LineSegments(map.geometry, ink);
      drawn.position.set(-0.12, -0.24, 0.001);
      cover.add(plate, drawn, circle(-0.22, 0.24, 0.17), circle(-0.22, 0.24, 0.07), circle(-0.22, 0.24, 0.015), circle(0.24, -0.3, 0.06), circle(0.44, -0.3, 0.06));
      cover.add(line([V(-0.05, 0.24, 0.005), V(0.2, 0.3, 0.005), V(0.24, 0.24, 0.005)], 0x2c1800), line([V(0.3, -0.3, 0.005), V(0.38, -0.3, 0.005)], 0x2c1800));
      for (let k = 0; k < 4; k++) cover.add(line(Array.from({ length: 40 }, (_, i) => V(0.1 + i * 0.008, 0.2 - k * 0.07 + Math.sin(i * (0.7 + k * 0.23) + k) * 0.018, 0.005)), 0x2c1800));
      cover.children.forEach((o) => o.material?.isLineBasicMaterial && (o.material.blending = THREE.NormalBlending));
      disc.add(face);
      // sounds and pictures, rising from the record
      const song = points(Math.round(5000 * HALF), 103, (i, r) => ({ p: [0, 0, 0], c: ["#ffd766", "#9fe0ff", "#ff9ac0", "#b0ffb0", "#ffffff"][i % 5], s: 0.03, a: [r(), i % 5, r(), r()] }),
        `float u = fract(a.x + uTime * 0.09); float k = a.y;
         float ang = k * 1.2566 + u * 7.0 + uTime * 0.2; float rad = 0.45 + u * 0.95;
         p = vec3(cos(ang) * rad, sin(ang) * rad, 0.05 + u * 0.55 + sin(u * 60.0 + k * 2.0 + uTime * 4.0) * 0.05 * (0.3 + a.z));
         p.xy += (vec2(a.z, a.w) - 0.5) * 0.03;
         alpha = uA * sin(u * 3.14159); sz = 0.018 + 0.028 * a.w;`);
      disc.add(song);
      const grooves = [0.14, 0.2, 0.33].map((rad) => circle(0, 0, rad));
      disc.add(...grooves);
      const back = glow(0xffb040, 3.4, { power: 0.3 });
      back.position.z = -0.3;
      const spark = glow(0xfff0c0, 0.7, { rays: 1, power: 0 });
      root.add(back, disc, cover, spark, probe, chart);
      return (m, t, now) => {
        // one tour of 34 seconds: the probe (the record on it), the record itself, the way out to the stars. Second view: the record plays.
        const c = Math.max(0, t) % 34;
        const shipNow = m < 0.5 && c < 10, plate = m >= 0.5 || (c >= 10 && c < 18), far2 = m < 0.5 && c >= 18;
        probe.visible = shipNow;
        chart.visible = far2;
        disc.visible = cover.visible = back.visible = plate;
        spark.visible = plate;
        // the probe turns slowly; then it comes close to the record on its side
        const near = smooth(c, 5, 9.6);
        probe.scale.setScalar(lerp(0.92, 2.7, near));
        probe.position.set(lerp(0.1, 0, near), lerp(0.12, -0.05, near), lerp(0, -0.3, near));
        probe.rotation.set(lerp(0.28, 0.05, near), lerp(-0.7 + c * 0.14, 0, near), lerp(0.06, 0, near));
        set(ringMark, "uPower", 0.6 * smooth(c, 3, 5) * (0.6 + 0.4 * Math.sin(now * 4)) * (1 - near * 0.8));
        disc.rotation.set(lerp(-0.25, -0.95, m), lerp(0.55 * Math.sin(now * 0.35), 0, m), lerp(0, now * 0.5, m));
        set(song, "uA", m * 0.9);
        cover.position.set(lerp(0.5, 1.1, m), lerp(-0.95, -1.5, m), lerp(0.35, -0.6, m));
        cover.rotation.set(-0.15, -0.35 + 0.25 * Math.sin(now * 0.3), 0.05);
        disc.position.set(lerp(-0.18, 0, m), lerp(0.32, 0, m), 0);
        const flash = cycle(now, 5);
        spark.position.set(-0.55 + flash * 0.5, 0.55, 0.4);
        set(spark, "uPower", (1 - m) * Math.exp(-Math.pow((flash - 0.5) * 9, 2)) * 0.9);
        chart.rotation.set(0.35, 0.12 * Math.sin(now * 0.2), 0);
        const out = smooth(c, 18.5, 24);
        routes.forEach((r, i) => {
          const u = i ? smooth(c, 29, 33.5) : smooth(c, 24, 28.5);
          set(r.dots, "uA", out);
          r.way.material.opacity = 0.8 * out;
          r.ship.position.copy(r.curve.getPoint(Math.max(0.02, out * 0.25 + u * 0.72)));
          set(r.goal, "uPower", 0.35 + 1.0 * u);
        });
        return m > 0.5 ? 2 : stepAt(c, [5, 10, 18, 24, 29, 34]);
      };
    },
  });

  return { einstein, cmb, cosmicweb: web, cartwheel, kepler16, cancri, jupiteraurora, carrington, webb, record };
}

export const MORE_VIEWS = { einsteinside: "einstein", cmbseeds: "cmb", cosmicwebdark: "cosmicweb", cartwheelhit: "cartwheel", kepler16sunset: "kepler16", cancriair: "cancri", jupiterpole: "jupiteraurora", carringtonearth: "carrington", webbfold: "webb", recordplay: "record" };
