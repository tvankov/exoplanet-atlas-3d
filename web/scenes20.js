import { CLOUD_GLSL } from "./kepler-clouds.js";
// The 3D pictures of ten more discoveries (the Einstein Cross, the oldest light, the cosmic web, the Cartwheel galaxy, Kepler-16b,
// 55 Cancri e, Jupiter's aurora, the solar storm of 1859, the Webb telescope, Voyager's golden record). Built from the same parts as
// scenes10.js. All are artist's pictures; Jupiter and the Earth wear the real maps of the project.

export function makeMoreScenes({ THREE, kit, starSurface, mulberry, isMobile, loadMap, bodyPlace, outPlace }) {
  const { renderer, tag, fade, pick, points, surface, ball, glow, rim, set, scene, far, stepAt, SHELL, ADD, HALF, DEG, smooth, clamp } = kit;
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

  let studio = null;
  const envMap = () => {
    if (studio) return studio;
    const room = new THREE.Scene();
    const panel = (color, power, at, w, h) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(...at);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x272a38, side: THREE.BackSide })));
    panel(0xfff2dc, 9, [6, 6, 7], 4, 4);
    panel(0x9ab4ff, 1.6, [-9, 1, 4], 5, 9);
    panel(0xffc890, 1.1, [2, -9, 3], 12, 6);
    panel(0xffffff, 0.7, [0, 7, -6], 14, 3);
    panel(0xd8e0ff, 0.55, [8, -1, -3], 2, 12);
    panel(0xffe8c8, 1.25, [-2, 1, 11], 13, 11);
    panel(0xfff0e0, 2.4, [5, 2, 10], 3, 12);
    panel(0xb8c4f0, 1.1, [0, 11, 2], 14, 14);
    const maker = new THREE.PMREMGenerator(renderer);
    studio = maker.fromScene(room, 0.02).texture;
    maker.dispose();
    return studio;
  };
  // a map of bumps: creases (foil, blankets) or fine grain (paint), drawn once
  const bumps = (seed, coarse, sharp) => {
    const N = 256, random = mulberry(seed), heights = new Float32Array(N * N);
    for (const [cell, weight] of [[coarse, 1], [coarse * 2, 0.5], [coarse * 5, 0.22]]) {
      const v = Array.from({ length: cell * cell }, () => random());
      const at = (x, y) => v[((y % cell) * cell + (x % cell)) % (cell * cell)];
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const fx = (x / N) * cell, fy = (y / N) * cell, ix = Math.floor(fx), iy = Math.floor(fy);
          const u = fx - ix, w = fy - iy;
          let h = at(ix, iy) * (1 - u) * (1 - w) + at(ix + 1, iy) * u * (1 - w) + at(ix, iy + 1) * (1 - u) * w + at(ix + 1, iy + 1) * u * w;
          if (sharp) h = 1 - Math.abs(h - 0.5) * 2;
          heights[y * N + x] += h * weight;
        }
    }
    const data = new Uint8Array(N * N * 4);
    const get = (x, y) => heights[((y + N) % N) * N + ((x + N) % N)];
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const n = V((get(x - 1, y) - get(x + 1, y)) * 3, (get(x, y - 1) - get(x, y + 1)) * 3, 1).normalize();
        data.set([(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255, 255], (y * N + x) * 4);
      }
    const map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.generateMipmaps = true;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
  };
  const real = (color, metalness, roughness, { bump, strength = 1, repeat = 1, coat = 0, glowing = 0, side = THREE.DoubleSide, map = null, flat = false } = {}) => {
    const material = new THREE.MeshPhysicalMaterial({ color, metalness, roughness, envMap: envMap(), envMapIntensity: 1.15, clearcoat: coat, clearcoatRoughness: 0.15, side, map, flatShading: flat });
    if (bump) {
      const own = bump.clone();
      own.repeat.set(repeat, repeat);
      own.needsUpdate = true;
      material.normalMap = own;
      material.normalScale.set(strength, strength);
    }
    if (glowing) material.emissive = new THREE.Color(color).multiplyScalar(glowing);
    return material;
  };

  // ---------------------------------------------------------------- 1. the Einstein Cross: one quasar, seen four times

  const einstein = scene({
    name: "einstein", second: "einsteinside", noteKey: "einsteinNote",
    note: ["Artist's picture, not to scale: the path of the light is strongly exaggerated.", "Künstlerische Darstellung, nicht maßstäblich: Der Weg des Lichts ist stark übertrieben.", "想像図(縮尺は正しくありません)。光の曲がりは大きく誇張しています。", "Художествено изображение, не в мащаб: пътят на светлината е силно преувеличен."],
    label: { name: ["Einstein Cross", "Einstein-Kreuz", "アインシュタインの十字架", "Кръстът на Айнщайн"], ly: 8e9 },
    legend: [["#9fd0ff", "one quasar, far behind", "ein Quasar, weit dahinter", "奥にある1つのクエーサー", "един квазар, далеч отзад"], ["#ffd9a0", "a galaxy in front bends its light", "eine Galaxie davor biegt sein Licht", "手前の銀河が光を曲げる", "галактика отпред огъва светлината"]],
    place: far(340.13, 3.36, 8e9), angle: [17, 21],
    captions: [
      ["It looks like four stars", "Sieht aus wie vier Sterne", "4つの星のように見えます", "Прилича на четири звезди"],
      ["Yet it is only one, seen four times", "Es ist aber nur einer, viermal gesehen", "実は1つが4回見えています", "Но е само една, видяна четири пъти"],
      ["The galaxy in front works like a magnifying glass", "Die Galaxie davor wirkt wie eine Lupe", "手前の銀河が虫めがねの役目", "Галактиката отпред действа като лупа"],
      ["Its light takes four detours to us", "Sein Licht nimmt vier Umwege zu uns", "光は4つの回り道で届きます", "Светлината минава по четири обиколни пътя"],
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
      const quasarTag = tag(["quasar: 8 billion light years", "Quasar: 8 Milliarden Lichtjahre", "クエーサー:80億光年", "квазар: 8 млрд. св.г."], "#cfe4ff", 0.15);
      const lensTag = tag(["galaxy in between", "Galaxie dazwischen", "間にある銀河", "галактика по средата"], "#ffd9a0", 0.15);
      const usTag = tag(["we", "wir", "私たち", "ние"], "#7dffbd", 0.17);
      quasarTag.position.set(0, 0.3, -1.45);
      lensTag.position.set(0, 0.3, 0.7);
      usTag.position.set(0.55, 0, 2.3);
      root.add(quasar, ways, us, core, quasarTag, lensTag, usTag);
      return (mode, t, now) => {
        const loop = Math.max(0, t) % 26;
        const m = Math.max(mode, smooth(loop, 10, 13.5) * (1 - smooth(loop, 23, 26)));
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
        root.scale.setScalar(lerp(1, 0.47, m));
        root.position.y = -0.14 * m;
        core.visible = m > 0.5;
        core.children.forEach((o) => set(o, "uA", m));
        for (const x of [quasarTag, lensTag, usTag]) fade(x, smooth(m, 0.75, 1));
        return m > 0.5 ? 3 : stepAt(loop, [4, 7.5, 26]);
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
      ["At first the universe was a hot fog", "Am Anfang war das All heißer Nebel", "はじめ宇宙は熱い霧でした", "В началото Вселената била гореща мъгла"],
      ["It cooled, and one could see through", "Er kühlte ab, und man konnte durchsehen", "冷えると見通せるようになりました", "Изстинала и станала прозрачна"],
      ["This first light still arrives today", "Dieses erste Licht kommt noch heute an", "最初の光は今も届いています", "Тази първа светлина още пристига"],
      ["Laid flat like a world map: the whole sky", "Ausgebreitet wie eine Weltkarte: der ganze Himmel", "世界地図のように広げた全天", "Разгънато като карта: цялото небе"],
      ["Orange spots: galaxies grew there later", "Orange Flecken: Dort wuchsen später Galaxien", "橙の斑点に、のちに銀河が育ちました", "Оранжевите петна: там израснали галактики"],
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
        gl_FragColor = vec4(mix(fire * (0.7 + 0.5 * mu), c * shade, cleared) * uA, 1.0 - uSee * 0.72);`, { uClear: { value: 1 }, uSee: { value: 0 } }, { side: THREE.DoubleSide }, roll);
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
      // the light on its way to us, from every side
      const rays = points(Math.round(2600 * HALF), 49, (i, r) => ({ p: onBall(r), c: r() < 0.5 ? "#ffd9a0" : "#ffffff", s: 0.022, a: [r(), r(), r(), r()] }),
        "float u = fract(a.x + uTime * 0.22); p *= 1.0 - u * 0.95; alpha = uA * sin(u * 3.14159) * 0.9; sz = 0.012 + 0.02 * a.y;");
      const usTag = tag(["we are here, in the middle", "wir, in der Mitte", "中心に私たち", "ние сме в средата"], "#7dffbd", 0.1);
      usTag.position.set(0, -0.22, 0.3);
      root.add(sky, halo, seeds, us, rays, usTag);
      return (m, t, now) => {
        const on = smooth(t, 0.1, 1.6);
        const c = Math.max(0, t) % 30;
        const clear = smooth(c, 5, 10);
        const flat = (1 - m) * smooth(c, 15.5, 19) * (1 - smooth(c, 27.5, 30));
        // for a while the ball turns thin like a window, and one sees the light travelling inwards to us
        const looking = (1 - m) * smooth(c, 10, 11) * (1 - smooth(c, 15, 16));
        sky.material.depthWrite = looking < 0.01;
        sky.material.transparent = looking > 0.01;
        set(sky, "uSee", looking);
        set(rays, "uA", looking);
        set(us, "uPower", looking * 1.2 + m);
        fade(usTag, looking);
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
      // close to the knot the dots become real galaxies: small spirals, each tipped its own way
      const spirals = Array.from({ length: 16 }, (_, i) => {
        const g = surface(new THREE.PlaneGeometry(1, 1), "vec2 q = vUv * 2.0 - 1.0; float rr = length(q), a = atan(q.y, q.x); float arm = pow(0.5 + 0.5 * sin(a * 2.0 - log(rr + 0.05) * 7.0), 2.0); float light = exp(-rr * rr * 22.0) * 1.4 + exp(-rr * 3.0) * (0.15 + 0.85 * arm) * (0.6 + noise(vec3(q * 14.0, 1.0))) * 0.8; vec3 c = mix(vec3(0.55, 0.7, 1.0), vec3(1.0, 0.85, 0.6), exp(-rr * rr * 10.0)); gl_FragColor = vec4(c * light * (1.0 - smoothstep(0.7, 1.0, rr)) * uA, 1.0);", {}, SHELL);
        g.position.copy(nodes[3]).add(V(gauss(r), gauss(r), gauss(r)).multiplyScalar(0.11));
        g.rotation.set((r() - 0.5) * 2.4, (r() - 0.5) * 2.4, r() * TAU);
        g.scale.setScalar(0.03 + 0.06 * r() * r());
        root.add(g);
        return g;
      });
      const home = tag(["we live in a small thread like this", "wir leben in so einem Faden", "私たちはこんな糸の中", "живеем в такава нишка"], "#7dffbd", 0.1);
      root.add(home);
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
        for (const g of spirals) set(g, "uA", smooth(close0, 0.45, 0.95) * on);
        const spot = threads[5];
        home.position.copy(nodes[spot[0]]).lerp(nodes[spot[1]], 0.5);
        fade(home, smooth(c, 20, 21.5) * (1 - smooth(c, 27, 28)));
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
      ["Today it looks like a wagon wheel", "Heute sieht sie aus wie ein Wagenrad", "今は車輪のような姿に", "Днес прилича на колело"],
      ["Pink clouds: here new stars are born", "Rosa Wolken: Hier entstehen neue Sterne", "ピンクの雲で新しい星が誕生", "Розови облаци: тук се раждат звезди"],
      ["A small galaxy races towards a big one", "Eine kleine Galaxie rast auf eine große zu", "小さな銀河が大きな銀河に突進します", "Малка галактика лети към голяма"],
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
         float deep = sqrt(a.x) * 1.15;
         float arm = floor(a.z * 2.0) * 3.14159 + deep * 4.6 + (a.y / 6.28318 - 0.5) * (1.9 - deep) + uTime * 0.03;
         p = mix(p, vec3(cos(arm) * uA * deep, sin(arm) * uA * deep, z), uS);
         alpha *= uB;`, { uS: { value: 1 } });
      stars.material.vertexShader = "uniform float uS;\n" + stars.material.vertexShader;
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
      // the two galaxies as they were before the hit: discs of starlight with spiral arms, dark dust lanes and pink star nurseries
      const spiral = (radius, turns, warm, cool, seed) => surface(new THREE.CircleGeometry(radius, 128), `
        vec2 q = vP.xy; float r = length(q) / uR; float ang = atan(q.y, q.x);
        vec2 w = vec2(fbm(vec3(q * 7.0, uSeed)), fbm(vec3(q * 7.0 + 4.0, uSeed))) - 0.5;
        float phase = 2.0 * (ang - length(q) * uTurns - uTime * 0.03) + w.x * 2.6;
        float arm = pow(0.5 + 0.5 * cos(phase), 2.2);
        float lane = pow(0.5 + 0.5 * cos(phase + 1.25 + w.y * 2.0), 7.0) * smoothstep(0.08, 0.28, r) * (1.0 - smoothstep(0.6, 0.95, r));
        float cloud = fbm(vec3(q * 19.0 + w * 5.0, uSeed + 2.0));
        float fall = exp(-r * 2.6) * (1.0 - smoothstep(0.72, 1.0, r));
        vec3 col = mix(uWarm, uCool, smoothstep(0.12, 0.55, r)) * fall * (0.55 + 2.6 * arm * (0.35 + 1.1 * cloud));
        col *= 1.0 - 0.85 * lane * (0.4 + cloud);
        float knot = smoothstep(0.68, 0.82, noise(vec3(q * 34.0 + w * 3.0, uSeed + 5.0))) * arm * smoothstep(0.18, 0.4, r) * (1.0 - smoothstep(0.7, 0.92, r));
        col += vec3(1.0, 0.32, 0.55) * knot * 0.9;
        float grain = smoothstep(0.8, 0.95, noise(vec3(q * 150.0, uSeed))) * (1.0 - smoothstep(0.6, 1.0, r));
        col += vec3(0.85, 0.9, 1.0) * grain * (0.25 + 0.75 * arm);
        col += vec3(1.0, 0.88, 0.66) * (exp(-r * r * 90.0) * 1.3 + exp(-r * r * 14.0) * 0.45);
        gl_FragColor = vec4(col * uA, 1.0);`, { uR: { value: radius }, uTurns: { value: turns }, uSeed: { value: seed }, uWarm: { value: new THREE.Color(warm) }, uCool: { value: new THREE.Color(cool) } }, { ...ADD, side: THREE.DoubleSide });
      const before = spiral(0.82, 8.4, 0xffc890, 0x6f9cff, 1);
      const core = glow(0xffd090, 0.8, { power: 0.8 });
      const bulge = points(Math.round(2500 * HALF), 71, (i, r) => ({ p: [gauss(r) * 0.06, gauss(r) * 0.06, gauss(r) * 0.03], c: "#ffe0b0", s: 0.02 }), "alpha = uA * 0.6;");
      const shot = new THREE.Group();
      const small = spiral(0.34, 17, 0xfff0d8, 0x8ab8ff, 7);
      small.rotation.set(0.5, -0.4, 0);
      shot.add(glow(0xa8ccff, 0.3, { power: 0.6 }), small, points(Math.round(700 * HALF), 73, (i, r) => ({ p: [gauss(r) * 0.11, gauss(r) * 0.11, gauss(r) * 0.05], c: r() < 0.5 ? "#bcd8ff" : "#ffffff", s: 0.016 }), "alpha = 0.5;"));
      const flash = glow(0xfff0d8, 2.4);
      plane.add(before, stars, dust, nebulae, bulge, core, shot, flash);
      // the two small neighbours that stand beside it in the pictures
      const friends = [[1.45, 0.55, 0.11, 0x9ac4ff], [1.55, -0.1, 0.13, 0xffc890]].map(([x, y, s, c]) => {
        const g = glow(c, s * 4);
        g.position.set(x, y, 0);
        plane.add(g);
        return g;
      });
      root.add(plane);
      return (m, t, now) => {
        const u = cycle(t, 22), hit = 0.3;
        const run = u < hit ? 0 : Math.min(1, (u - hit) / 0.45);
        // the story: before the hit a full disc; then the ring runs out
        const front = u < hit ? 0.55 : lerp(0.5, 1.05, Math.pow(run, 0.8));
        const way = (u - hit) / 0.26;
        set(stars, "uA", front);
        const bright = u > 0.96 ? (1 - u) / 0.04 : smooth(u, 0, 0.04);
        set(stars, "uB", bright * lerp(0.4, 1, smooth(run, 0, 0.3)));
        const whole = 1 - smooth(run, 0, 0.3);
        set(before, "uA", bright * whole);
        before.visible = whole > 0.01;
        before.scale.setScalar(1 + run * 0.6);
        set(small, "uA", way < 0.3 ? 1 : Math.max(0.35, 1 - (way - 0.3)));
        set(dust, "uA", front);
        set(dust, "uB", bright * smooth(run, 0.05, 0.4));
        set(stars, "uS", 1 - smooth(run, 0, 0.35));
        set(nebulae, "uA", front);
        set(nebulae, "uB", bright * smooth(run, 0.15, 0.6));
        set(bulge, "uA", 1);
        // the intruder: falls through the middle, and today has flown off
        // it comes from the front above, goes through the middle and leaves behind
        const k = Math.max(-1.15, way);
        shot.position.set(way < 0 ? -k * 0.55 : Math.min(1.55, k * 1.1), way < 0 ? -k * 0.85 : -Math.min(0.55, k * 0.5), way < 0 ? -k * 0.5 : -Math.min(0.3, k));
        shot.scale.setScalar(way < 0 ? 1.6 : 1);
        shot.visible = way > -1.15;
        set(flash, "uPower", Math.exp(-Math.pow((u - hit) * 24, 2)) * 1.3);
        plane.rotation.z = 0.3 + now * 0.02;
        // told in order: the small one comes, hits, the ring runs out, and today's wheel with its pink clouds
        return u < hit - 0.03 ? 2 : u < 0.55 ? 3 : u < 0.78 ? 0 : 1;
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
      ["One after the other, then night", "Eine nach der anderen, dann wird es Nacht", "順に沈んで夜になります", "Една след друга, после пада нощ"],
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
        vec3 curl = vec3(fbm(q * 13.0 + warp * 5.0), fbm(q * 13.0 + warp * 5.0 + 3.1), fbm(q * 13.0 + warp * 5.0 + 7.7)) - 0.5;
        warp += curl * 0.45;
        float band = fbm(vec3(q.y * 8.0 + warp.y * 3.2 + curl.x * 1.2, warp.x * 2.0, warp.z * 2.0));
        float fine = noise(vec3(q.x * 14.0 + warp.x * 14.0, q.y * 52.0 + warp.y * 16.0, q.z * 14.0 + curl.z * 9.0));
        float tiny = noise(vec3(q * 90.0 + curl * 30.0)) * 0.6 + noise(vec3(q * 210.0 + warp * 40.0)) * 0.4 - 0.5;
        float spot = 1.0 - smoothstep(0.1, 0.24, length((q - normalize(vec3(0.5, -0.32, 0.8))) * vec3(0.75, 1.6, 0.75)) + warp.x * 0.12);
        vec3 sun = normalize((viewMatrix * vec4(-uFrom, 0.0)).xyz); float day = smoothstep(-0.2, 0.5, dot(normalize(vN), sun));
        vec3 c = mix(vec3(0.2, 0.07, 0.07), vec3(0.66, 0.32, 0.16), smoothstep(0.34, 0.5, band));
        c = mix(c, vec3(0.92, 0.7, 0.42), smoothstep(0.5, 0.6, band));
        c = mix(c, vec3(1.0, 0.92, 0.76), smoothstep(0.62, 0.74, band + curl.y * 0.3));
        c = mix(c, vec3(0.28, 0.36, 0.56), smoothstep(0.5, 0.92, abs(q.y) + curl.x * 0.2));
        float oval = smoothstep(0.7, 0.8, noise(q * 7.5 + warp * 2.0 + 4.0)) * smoothstep(0.2, 0.45, abs(q.y));
        c = mix(c, vec3(0.98, 0.94, 0.86), oval * 0.8);
        c *= 0.7 + 0.6 * fine;
        c *= 1.0 + tiny * 0.55 * uNear;
        c = mix(c, vec3(0.75, 0.25, 0.12) * (0.8 + 0.4 * fine), spot);
        gl_FragColor = vec4(c * (0.08 + 0.95 * day) * (0.35 + 0.65 * mu) + vec3(0.9, 0.55, 0.35) * pow(1.0 - mu, 3.0) * day * 0.55, 1.0);`, { uFrom: { value: V(1, 0, 0) }, uNear: { value: 0 } });
      world.add(body, rim(0.139, 0xffd0a0, 0.45));
      const track = (rad) => line(Array.from({ length: 129 }, (_, i) => V(Math.cos((i / 128) * TAU) * rad, 0, Math.sin((i / 128) * TAU) * rad)), 0x8a7ac0, 0.55);
      const path = track(0.95);
      system.add(orange, red, world, path);
      // the sunset, seen from high in the air of the planet: a sea of cloud to the horizon, the sky turning from blue to fire,
      // the big orange sun and the small red one going down one after the other
      const evening = surface(new THREE.PlaneGeometry(16, 16), `
        vec2 q = vP.xy;
        float hor = -0.32;
        vec2 s1 = vec2(-0.3, uOne), s2 = vec2(0.36, uTwo);
        float low = 1.0 - smoothstep(-0.25, 0.75, uOne);
        float night = smoothstep(-0.3, -0.75, uTwo);
        float y = q.y - hor;
        vec3 top = mix(vec3(0.07, 0.14, 0.36), vec3(0.03, 0.03, 0.13), low);
        vec3 mid = mix(vec3(0.42, 0.44, 0.62), vec3(0.45, 0.16, 0.3), low);
        vec3 band = mix(vec3(0.95, 0.72, 0.5), vec3(1.0, 0.36, 0.08), low);
        vec3 col = mix(band, mid, smoothstep(0.02, 0.5, y));
        col = mix(col, top, smoothstep(0.35, 1.5, y));
        float d1 = length(q - s1), d2 = length(q - s2);
        vec3 c1 = mix(vec3(1.0, 0.82, 0.5), vec3(1.0, 0.45, 0.12), low), c2 = vec3(1.0, 0.3, 0.14);
        float g1 = smoothstep(-0.55, -0.15, uOne), g2 = smoothstep(-0.55, -0.15, uTwo);
        col += c1 * (exp(-d1 * 3.6) * 0.4 + exp(-d1 * 13.0) * 0.25) * g1 + c2 * (exp(-d2 * 6.0) * 0.4 + exp(-d2 * 18.0) * 0.4) * g2;
        // high thin streaks of cloud in front of the suns, lit from below
        vec2 cp = vec2(q.x * 1.3 + uTime * 0.012, y * 11.0);
        float streak = fbm(vec3(cp + (fbm(vec3(cp * 1.7, 2.0)) - 0.5) * 1.6, 1.0));
        float thin = smoothstep(0.52, 0.72, streak) * smoothstep(0.02, 0.16, y) * (1.0 - smoothstep(0.5, 0.95, y));
        // the discs, a little flattened near the horizon
        vec2 f1 = (q - s1) * vec2(1.0, 1.0 + 0.22 * low), f2 = (q - s2) * vec2(1.0, 1.0 + 0.2 * low);
        float disc1 = 1.0 - smoothstep(0.118, 0.126, length(f1)), disc2 = 1.0 - smoothstep(0.058, 0.064, length(f2));
        col = mix(col, mix(vec3(1.0, 0.86, 0.52), vec3(1.0, 0.62, 0.2), low) * (1.0 - 0.22 * pow(length(f1) / 0.125, 4.0)), disc1);
        col = mix(col, vec3(1.0, 0.42, 0.22) * (1.0 - 0.22 * pow(length(f2) / 0.063, 4.0)), disc2);
        vec3 streakTone = mix(vec3(0.22, 0.14, 0.24), c1 * 1.05, exp(-d1 * 2.2) * 0.9);
        col = mix(col, streakTone, thin * 0.75);
        float stars = step(0.985, noise(vec3(q * 90.0, 7.0))) * smoothstep(0.35, 1.2, y) * (0.25 + 0.75 * night);
        col += vec3(stars);
        if (y < 0.0) {
          // the sea of cloud below, soft and deep
          float down = -y, f = 1.25;
          float night_ = 1.0 - 0.6 * night;
          vec3 shade = mix(vec3(0.2, 0.14, 0.3), vec3(0.14, 0.055, 0.15), low) * night_;
          vec3 body = mix(vec3(0.62, 0.42, 0.5), vec3(0.52, 0.19, 0.22), low) * night_;
          vec3 lit = mix(vec3(1.0, 0.86, 0.68), vec3(1.0, 0.54, 0.2), low) * night_;
          vec3 haze = band * (0.78 - 0.35 * night);
          vec3 sun = normalize(vec3(s1.x, max(s1.y - hor, 0.0), f));
          vec3 ray = normalize(vec3(q.x, y, f));
          vec3 sea = cloudSea(vec2(0.0, uTime * 0.07), normalize(vec2(q.x, f)), down / length(vec2(q.x, f)), uEye, sun, max(dot(ray, sun), 0.0) * g1,
            shade, body, lit, haze, hash(vec3(gl_FragCoord.xy, 1.0)));
          col = mix(haze, sea, smoothstep(0.0, 0.04, down));
        }
        col *= 1.0 - 0.4 * night * step(0.0, y);
        col = mix(col, vec3(0.93, 0.74, 0.55) * (0.85 + 0.3 * fbm(vec3(q * 2.5 + vec2(0.0, uTime * 0.9), 3.0))), uVeil);
        gl_FragColor = vec4(col, uA);`, { uOne: { value: 0.7 }, uTwo: { value: 0.5 }, uEye: { value: 1 }, uVeil: { value: 0 } }, { transparent: true, depthWrite: false, depthTest: false });
      // the cloud itself (shared with the station one can land on)
      evening.material.fragmentShader = evening.material.fragmentShader.replace("void main()", CLOUD_GLSL + " void main()");
      evening.position.z = 0;
      evening.renderOrder = 2;
      root.add(system, evening);
      // the story may switch to the evening at any moment: the flight down then takes its own unhurried time (7 s), not the quick change of views
      let own = 0, landed = 0, lastNow = null;
      return (m, t, now) => {
        // one round of 34 seconds: the two suns and their planet, then an evening on it
        const c = Math.max(0, t) % 34;
        const dt = lastNow === null ? 0 : Math.min(0.1, Math.max(0, now - lastNow));
        lastNow = now;
        own = Math.min(1, Math.max(0, own + (m > 0.01 ? dt / 7 : -dt / 2.5)));
        landed = own > 0.6 ? landed + dt : 0;
        // first the flight down to the planet (it comes to the middle and grows), then through its haze into the evening sky
        const near = Math.max(smooth(own, 0, 0.62), smooth(c, 8.5, 14) * (1 - smooth(c, 31.2, 34)));
        const sunset = Math.max(smooth(own, 0.5, 0.78), smooth(c, 12.8, 15) * (1 - smooth(c, 30.4, 32.4)));
        const sink = Math.max(smooth(own, 0.55, 1), smooth(c, 13.4, 18.5) * (1 - smooth(c, 30.4, 32.4)));
        set(evening, "uEye", lerp(3.4, 1.0, sink));
        set(evening, "uVeil", sunset * (1 - smooth(sink, 0.0, 0.45)));
        set(body, "uNear", near);
        const a = now * 1.1;
        orange.position.set(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.11);
        red.position.set(-Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45);
        const b = now * 0.22 + 1.2;
        world.position.set(Math.cos(b) * 0.95, 0, Math.sin(b) * 0.95);
        body.material.uniforms.uFrom.value.copy(world.position).applyEuler(system.rotation);
        body.rotation.y = now * 0.6 * (1 - near * 0.85);
        const dive = near * near;
        world.position.multiplyScalar(1 - near);
        world.scale.setScalar(1 + dive * 14);
        const away = Math.max(0, 1 - near * 2.2);
        orange.scale.setScalar(0.2 * away);
        red.scale.setScalar(0.12 * away);
        orange.visible = red.visible = away > 0;
        path.material.opacity = 0.55 * away;
        system.visible = sunset < 0.99;
        system.rotation.x = 0.42 * (1 - near);
        evening.visible = sunset > 0.01;
        set(evening, "uA", sunset);
        const down = m > 0.01 ? Math.min(1, Math.max(0, landed - 2) / 16) : Math.min(1, Math.max(0, c - 15.5) / 15.5);
        set(evening, "uOne", lerp(0.55, -0.72, down));
        set(evening, "uTwo", lerp(0.78, -0.62, down));
        return sunset > 0.5 ? (down < 0.55 ? 2 : 3) : stepAt(c, [6, 12, 34]);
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
      const sun = kit.sunBall({ hot: 0xfff2d0, mid: 0xffb84a, cool: 0xa83c04, cells: 9, loops: 9, photo: true });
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
      ["Four moons; Io feeds the aurora with its volcanoes", "Vier Monde: Io füttert mit Vulkanen das Polarlicht", "イオ:火山がオーロラの源", "Йо: вулканите ѝ захранват сиянието"],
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
        // the same field line goes on to the south pole: the stream and the spot, mirrored
        const south = new THREE.Group();
        south.scale.y = -1;
        const lower = new THREE.Points(stream.geometry, stream.material);
        lower.frustumCulled = false;
        const under = glow(color, 0.34 * (0.5 + strength), { power: 1.6 * strength, rays: 0.3 });
        under.position.set(spot.position.x, -spot.position.y, spot.position.z);
        south.add(lower, line(curve.getPoints(60), color, 0.3));
        g.add(south, under);
        const track = line(Array.from({ length: 129 }, (_, i) => V(Math.cos((i / 128) * TAU) * dist, 0, Math.sin((i / 128) * TAU) * dist)), color, 0.22);
        g.add(ball0, path, stream, spot, track);
        return { g, ball0, path, stream, spot, under, track, dist, strength, color };
      });
      world.add(body, rim(0.835, 0xffd8b0, 0.35), caps, ...moons.map((x) => x.g));
      root.add(world);
      const names = [["Io", "Io", "イオ", "Йо"], ["Europa", "Europa", "エウロパ", "Европа"], ["Ganymede", "Ganymed", "ガニメデ", "Ганимед"], ["Callisto", "Kallisto", "カリスト", "Калисто"]].map((words, i) => {
        const sprite = tag(words, moons[i].color, 0.1);
        world.add(sprite);
        return sprite;
      });
      const at = V(0, 0, 0);
      return (m, t, now) => {
        const c = Math.max(0, t) % 24;
        const which = Math.floor(c / 6);
        moons.forEach((x, i) => {
          const bright = i === which ? 1 : 0.45;
          // the real order of their speeds: Io 1.8 days, Europa 3.6, Ganymede 7.2, Callisto 16.7
          const turn = -1.3 + i * 1.55 + t * 0.42 * (1.77 / [1.77, 3.55, 7.15, 16.69][i]);
          x.g.rotation.y = turn;
          x.ball0.position.set(x.dist, 0, 0);
          x.ball0.scale.setScalar(isMobile ? 0.95 : 0.8);
          x.ball0.rotation.y = now * 0.2;
          set(x.stream, "uA", bright);
          set(x.spot, "uPower", 1.6 * x.strength * bright * (0.8 + 0.3 * Math.sin(now * 5 + i)));
          set(x.under, "uPower", 1.3 * x.strength * bright * (0.8 + 0.3 * Math.sin(now * 5 + i + 1)));
          x.path.material.opacity = 0.65 * bright * x.strength;
          x.track.material.opacity = 0.14 + 0.2 * (i === which);
          at.set(x.dist, 0, 0).applyAxisAngle(V(0, 1, 0), turn);
          names[i].position.copy(at).add(V(0, -0.17, 0.05));
          names[i].material.opacity = i === which ? 1 : 0.55;
        });
        body.rotation.y = now * 0.09;
        caps.children.forEach((cap) => cap.children.forEach((crown) => lit(crown, smooth(t, 0.2, 3))));
        world.rotation.set(lerp(0.48, 1.0, m), 0, lerp(-0.12, 0, m));
        world.scale.setScalar(lerp(0.96, 1.08, m) * (isMobile ? 0.57 : 1));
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
      // its front: a swelling shell of fine threads, brightest where one looks along it
      const turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir);
      const front = surface(new THREE.SphereGeometry(1, 96, 64, 0, TAU, 0, 1.0), `
        vec3 d = normalize(vP);
        vec3 flow = vec3(0.0, -uTime * 0.35, 0.0);
        vec3 warp = vec3(fbm(d * 3.0 + flow), fbm(d * 3.0 + 5.2), fbm(d * 3.0 + 9.1)) - 0.5;
        float n = fbm(d * 7.0 + warp * 3.5 + flow);
        float thread = pow(clamp(1.0 - abs(fbm(d * 13.0 + warp * 6.0 + flow) - 0.5) * 7.0, 0.0, 1.0), 3.0);
        float mu = min(abs(dot(normalize(vN), normalize(vV))), 1.0);
        float edge = pow(1.0 - mu, 1.3);
        float rimFade = smoothstep(0.54, 0.95, d.y);
        vec3 c = mix(vec3(1.0, 0.22, 0.04), vec3(1.0, 0.78, 0.42), n);
        gl_FragColor = vec4(c * (edge * (0.5 + 1.4 * n) + thread * 0.75 + pow(n, 4.0) * 0.6) * rimFade * uA * 1.1, 1.0);`, {}, SHELL, "p *= 1.0 + 0.28 * (fbm(position * 4.0 + vec3(0.0, uTime * 0.3, 0.0)) - 0.5);");
      front.quaternion.copy(turn);
      front.position.copy(sunAt);
      storm.add(front);
      const rope = mulberry(99);
      const ropes = Array.from({ length: 9 }, (_, k) => {
        const twist = (k / 9) * TAU, path = Array.from({ length: 80 }, (_, j) => {
          const u = j / 79, up = Math.sin(Math.PI * u), side = (u - 0.5) * 1.15;
          const wind = u * 17 + twist;
          return V(side * (0.45 + 0.55 * up) + Math.cos(wind) * 0.075 * up, 0.55 + 0.34 * up + Math.sin(wind) * 0.075 * up, Math.sin(wind * 0.6 + twist) * 0.11 * up + (rope() - 0.5) * 0.02);
        });
        const tube = surface(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 160, 0.006 + rope() * 0.012, 6), "float n = fbm(vec3(vUv.x * 14.0 - uTime * 2.2, vUv.y * 3.0, uB)); float ends = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x); gl_FragColor = vec4(mix(vec3(1.0, 0.2, 0.03), vec3(1.0, 0.85, 0.5), n * n) * (0.2 + 2.4 * n * n) * (0.35 + 0.65 * ends) * uA, 1.0);", {}, SHELL);
        set(tube, "uB", k * 1.7);
        const g = new THREE.Group();
        g.quaternion.copy(turn);
        g.position.copy(sunAt);
        g.add(tube);
        storm.add(g);
        return { g, tube };
      });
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
        const out = Math.max(0, go), gone = smooth(go, 0.02, 0.14) * (1 - smooth(go, 0.9, 1.25)) * (m < 0.5 ? 1 : 0);
        front.scale.setScalar(0.66 + out * length * 0.86);
        set(front, "uA", gone);
        front.visible = gone > 0.01;
        for (const { g, tube } of ropes) {
          g.visible = gone > 0.01;
          g.scale.setScalar(0.62 + out * length * 0.72);
          set(tube, "uA", gone * (1 - smooth(go, 0.5, 1.1) * 0.6));
        }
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
      ["Too wide for the rocket: launched folded", "Zu breit für die Rakete: gefaltet gestartet", "ロケットに入らず、畳んで打ち上げ", "Твърде широк за ракетата: изстрелян сгънат"],
      ["Unfolded in space: the shield first, then the mirrors", "Im All entfaltet: erst der Schild, dann die Spiegel", "宇宙で展開:先に日よけ、次に鏡", "Разгънат в космоса: първо щитът, после огледалата"],
      ["It gathers light from the front, away from the Sun", "Es sammelt Licht von vorn, weg von der Sonne", "太陽と反対側の正面から光を集めます", "Събира светлина отпред, далеч от Слънцето"],
      ["Sun and Earth stay below the shield", "Sonne und Erde bleiben unter dem Schild", "太陽と地球は日よけの下側です", "Слънцето и Земята остават под щита"],
    ],
    make(root) {
      const craft = new THREE.Group();
      // real materials: polished gold, crinkled gold blankets, silvery-violet foil, black carbon
      const fineBumps = bumps(5, 40, false), creases = bumps(6, 7, true);
      const goldMirror = real(0xffc560, 1, 0.3, { bump: fineBumps, strength: 0.05, glowing: 0.26 });
      const goldFoil = real(0xd9a441, 1, 0.34, { bump: creases, strength: 0.7, repeat: 1.5 });
      const carbon = real(0x1c1d22, 0.4, 0.5, { bump: fineBumps, strength: 0.4, repeat: 3 });
      const alu = real(0xb4bac6, 1, 0.3);
      const white = real(0xdcdad4, 0.15, 0.45, { bump: fineBumps, strength: 0.15, coat: 0.3 });
      // 18 hexagons in two rings round the empty middle
      const size = 0.165, mirrors = new THREE.Group(), wings = [new THREE.Group(), new THREE.Group()];
      // one segment: a shallow dish with flat top and bottom and a narrow bevelled rim, so that each one catches its own light
      const corner = (k, radius) => [Math.cos((k / 6) * TAU) * radius, Math.sin((k / 6) * TAU) * radius];
      const hollow = 0.8, face = size * 0.9, outer = size * 0.975, STEPS = 6;
      const spots = [], tilts = [];
      const put = (x, y, z, n) => {
        spots.push(x, y, z);
        tilts.push(n.x, n.y, n.z);
      };
      for (let k = 0; k < 6; k++) {
        const a = corner(k, face), b = corner(k + 1, face), c = corner(k, outer), d = corner(k + 1, outer);
        const at = (i, j) => {
          const x = (a[0] * i + b[0] * j) / STEPS, y = (a[1] * i + b[1] * j) / STEPS;
          put(x, y, hollow * (x * x + y * y), V(-2 * hollow * x, -2 * hollow * y, 1).normalize());
        };
        for (let i = 0; i < STEPS; i++)
          for (let j = 0; i + j < STEPS; j++) {
            at(i, j); at(i + 1, j); at(i, j + 1);
            if (i + j < STEPS - 1) { at(i + 1, j); at(i + 1, j + 1); at(i, j + 1); }
          }
        const out = corner(k + 0.5, 1), slope = V(out[0], out[1], 0.9).normalize(), high = hollow * face * face, low = high - 0.022;
        for (const [q, z] of [[a, high], [c, low], [b, high], [b, high], [c, low], [d, low]]) put(q[0], q[1], z, slope);
      }
      const hex = new THREE.BufferGeometry();
      hex.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
      hex.setAttribute("normal", new THREE.Float32BufferAttribute(tilts, 3));
      hex.setAttribute("uv", new THREE.Float32BufferAttribute(spots.flatMap((v, i) => (i % 3 === 0 ? [v / size, spots[i + 1] / size] : [])), 2));
      const rear = new THREE.CylinderGeometry(outer, outer, 0.02, 6).rotateY(Math.PI / 6).rotateX(Math.PI / 2);
      const goldSegment = real(0xffffff, 1, 0.24, { bump: fineBumps, strength: 0.05 });
      goldSegment.vertexColors = true;
      goldSegment.emissive = new THREE.Color(0x4a2c06);
      const deep = new THREE.Color(0xb06a14), bright = new THREE.Color(0xfff0a8), mixed = new THREE.Color();
      // the sheen runs across the whole mirror, from the upper left to the lower right
      const sheen = (x, y) => {
        const own = hex.clone(), colors = [];
        for (let i = 0; i < spots.length; i += 3) {
          const t = 0.5 + ((y + spots[i + 1]) * 0.8 - (x + spots[i]) * 0.6) * 0.95;
          mixed.copy(deep).lerp(bright, Math.min(1, Math.max(0, t)));
          colors.push(mixed.r, mixed.g, mixed.b);
        }
        own.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
        return own;
      };
      for (let q = -2; q <= 2; q++) {
        for (let r = -2; r <= 2; r++) {
          if (Math.abs(q + r) > 2 || (!q && !r)) continue;
          const x = size * 1.5 * q, y = size * Math.sqrt(3) * (r + q / 2);
          const seg = new THREE.Mesh(sheen(x, y), goldSegment);
          const behind = new THREE.Mesh(rear, carbon);
          behind.position.z = -0.014;
          seg.add(behind);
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
      const dark = carbon;
      const rod = (a, b, radius = 0.009) => {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 10), carbon);
        mesh.position.copy(a).lerp(b, 0.5);
        mesh.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
        return mesh;
      };
      const tip = V(0, 0.3, 0.95);
      const second = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 48).rotateX(Math.PI / 2), goldMirror);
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
        const layer = new THREE.Mesh(geo, real(i === 4 ? 0xe4d8ee : 0xb9a2d0, 0.92, 0.3, { bump: creases, strength: 0.28, repeat: 0.9 }));
        layer.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(kite.getPoints().map((p) => V(p.x, 0, -p.y))), new THREE.LineBasicMaterial({ color: 0x8a7aa0 })));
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
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.26, 4).rotateX(Math.PI / 2), carbon);
      snout.position.set(0, 0.3, 0.1);
      snout.add(new THREE.LineSegments(new THREE.EdgesGeometry(snout.geometry), new THREE.LineBasicMaterial({ color: 0x77778a })));
      craft.add(snout);
      // the rim round the small mirror
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.012, 12, 48), carbon);
      collar.position.copy(tip);
      craft.add(collar);
      // the two long beams that carry the folded shield, fore and aft, the two booms that pull it out to the sides, and the flap at the back
      for (const s of [1, -1]) {
        craft.add(rod(V(0, -0.52, 0.02), V(0, -0.56, s * 0.8), 0.022), rod(V(0, -0.66, 0), V(s * 1.23, -0.64, 0), 0.012));
        for (const x of [-0.5, 0.5]) craft.add(rod(V(0, -0.86, s * 0.1), V(x, -0.82, s * 0.5), 0.004));
      }
      const flap = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22).rotateX(-Math.PI / 2.4), real(0xb9a2d0, 0.9, 0.32));
      flap.position.set(0, -0.8, -0.94);
      craft.add(flap);
      // under the shield, on the side of the Sun: the machine box in gold foil, solar cells, radio dish, small engines and star cameras
      const bus = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.36), goldFoil);
      bus.position.y = -0.96;
      bus.add(new THREE.LineSegments(new THREE.EdgesGeometry(bus.geometry), new THREE.LineBasicMaterial({ color: 0x4a3410 })));
      const grid = document.createElement("canvas");
      grid.width = 128;
      grid.height = 384;
      const pen = grid.getContext("2d");
      pen.fillStyle = "#c8ccd4";
      pen.fillRect(0, 0, 128, 384);
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 5; x++) {
          pen.fillStyle = `rgb(${14 + ((x * 7 + y * 3) % 5) * 3}, ${28 + ((x + y * 5) % 7) * 4}, ${92 + ((x * 3 + y) % 6) * 9})`;
          pen.fillRect(x * 25 + 3, y * 24 + 2, 23, 22);
        }
      const panelMap = new THREE.CanvasTexture(grid);
      panelMap.colorSpace = THREE.SRGBColorSpace;
      panelMap.anisotropy = 8;
      const cells = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.012, 0.9), real(0xffffff, 0.45, 0.22, { map: panelMap, coat: 1 }));
      cells.position.set(0, -1.14, -0.62);
      cells.rotation.x = -0.45;
      const dish = new THREE.Mesh(new THREE.SphereGeometry(0.17, 48, 16, 0, TAU, 0, 0.75), white);
      dish.position.set(0, -1.34, 0.18);
      dish.add(new THREE.LineSegments(new THREE.EdgesGeometry(dish.geometry, 8), new THREE.LineBasicMaterial({ color: 0x55586a })));
      craft.add(bus, cells, dish, rod(V(0, -1.06, 0.1), V(0, -1.17, 0.18), 0.012), rod(V(0, -1.17, 0.18), V(0, -1.27, 0.18), 0.006));
      for (const [x, z] of [[0.21, 0.19], [-0.21, 0.19], [0.21, -0.19], [-0.21, -0.19]]) {
        const jet = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 10, 1, true), alu);
        jet.position.set(x, -1.06, z);
        const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.08, 12), carbon);
        eye.position.set(x * 0.55, -1.08, z * 1.05);
        eye.rotation.x = z > 0 ? 0.9 : -0.9;
        craft.add(jet, eye);
      }
      craft.position.y = 0.05;
      // which way it looks: starlight comes in from the front, the mirror throws it to the small mirror and back into the middle;
      // sunlight comes from below and ends at the shield
      const starlight = points(Math.round(2600 * HALF), 117, (i, r) => {
        const a = r() * TAU, rad = Math.sqrt(r()) * 0.34;
        return { p: [0, 0, 0], c: r() < 0.6 ? "#bfe0ff" : "#ffffff", s: 0.022, a: [r(), Math.cos(a) * rad, Math.sin(a) * rad, r()] };
      }, `float u = fract(a.x + uTime * 0.22);
         vec3 from = vec3(a.y, 0.3 + a.z, 2.3), hit = vec3(a.y, 0.3 + a.z, 0.03), small = vec3(a.y * 0.15, 0.3 + a.z * 0.15, 0.93), in_ = vec3(0.0, 0.3, 0.2);
         p = u < 0.55 ? mix(from, hit, u / 0.55) : u < 0.83 ? mix(hit, small, (u - 0.55) / 0.28) : mix(small, in_, (u - 0.83) / 0.17);
         alpha = uA * smoothstep(0.0, 0.08, u); sz = 0.016 + 0.014 * a.w;`);
      const sunlight = points(Math.round(1600 * HALF), 118, (i, r) => ({ p: [0, 0, 0], c: r() < 0.6 ? "#ffb040" : "#ffe080", s: 0.024, a: [r(), r() - 0.5, r() * 2 - 1, r()] }),
        `float u = fract(a.x + uTime * 0.3); p = vec3(a.y * 0.6, mix(-2.0, -0.87, u), a.z * 0.75); alpha = uA * sin(u * 3.14159); sz = 0.018 + 0.016 * a.w;`);
      const starWords = tag(["light of far stars", "Licht ferner Sterne", "遠い星の光", "светлина от далечни звезди"], "#cfe4ff", isMobile ? 0.19 : 0.13);
      const sunWords = tag(["Sun and Earth", "Sonne und Erde", "太陽と地球", "Слънце и Земя"], "#ffc860", isMobile ? 0.19 : 0.13);
      const shieldWords = tag(["shield", "Schild", "日よけ", "щит"], "#e4d8ee", isMobile ? 0.17 : 0.11);
      starWords.position.set(0, 0.95, 1.25);
      sunWords.position.set(0, -1.75, 0.2);
      shieldWords.position.set(0, -0.38, -0.95);
      craft.add(starlight, sunlight, starWords, sunWords, shieldWords);
      const shine = glow(0xffc060, 1.7, { power: 0.08 });
      shine.position.y = 0.3;
      root.add(shine, craft);
      return (m, t, now) => {
        // one round of 45 seconds: it unfolds, then the tour (all of it, close to the mirror, from below, along the shield), then from the
        // side which way it looks. Second view: folding.
        const round = Math.max(0, t) % 45;
        const cycleOpen = smooth(0.5 - 0.5 * Math.cos(now * 0.55), 0.15, 0.85);
        const booms = lerp(smooth(round, 1.5, 3.8), cycleOpen, m), sheets = lerp(smooth(round, 3.5, 5.5), cycleOpen, m), wide = lerp(smooth(round, 5.8, 8.4), cycleOpen, m);
        wings.forEach((w, i) => (w.rotation.y = (i ? 1 : -1) * (1 - wide) * 1.75));
        shield.forEach((layer, i) => (layer.scale.set(lerp(0.35, 1, booms), 1, 1), (layer.position.y = -0.52 - i * lerp(0.016, 0.075, sheets))));
        const look = (1 - m) * smooth(round, 34.5, 37) * (1 - smooth(round, 43.5, 45));
        const c = Math.min(26, Math.max(0, round - 9));
        const to = (from, till) => smooth(c, from, from + 2.5) * (1 - smooth(c, till, till + 2.5));
        const mirror = (1 - m) * to(5, 10.5), under = (1 - m) * to(12, 17), side = (1 - m) * to(18.5, 23);
        const scale = lerp(1 + 0.85 * mirror + 0.45 * under + 0.2 * side, isMobile ? 0.72 : 0.85, look);
        craft.scale.setScalar(scale);
        craft.position.set(0, 0.05 - 0.3 * scale * mirror + 0.75 * under + 0.45 * side, 0);
        craft.rotation.set(0.12 - 0.7 * under + 0.2 * side, -0.45 + 0.55 * Math.sin(now * 0.22) * (1 - mirror * 0.7) + 1.1 * under * 0.6 - 0.7 * side, 0);
        // seen exactly from the side: the mirror looks to the right
        craft.rotation.x = lerp(craft.rotation.x, 0.04, look);
        craft.rotation.y = lerp(craft.rotation.y, Math.PI / 2, look);
        craft.position.x = -0.05 * look;
        craft.position.y = lerp(craft.position.y, 0.3, look);
        set(starlight, "uA", look);
        set(sunlight, "uA", look);
        fade(starWords, look);
        fade(sunWords, look * smooth(round, 38.5, 40));
        fade(shieldWords, look);
        shine.visible = mirror < 0.3 && under < 0.3 && look < 0.3;
        if (m > 0.5) return 3;
        if (round < 9) return round < 3.5 ? 4 : 5;
        if (round >= 35) return round < 39.5 ? 6 : 7;
        return stepAt(c, [6, 12.5, 19, 27]);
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
      const grain = bumps(11, 40, false), crumple = bumps(12, 8, true);
      const white = real(0xd9d6cc, 0.05, 0.55, { bump: grain, strength: 0.25, coat: 0.25 });
      const black = real(0x17181d, 0.35, 0.48, { bump: crumple, strength: 0.6, repeat: 2 });
      const grey = real(0xa8aeba, 1, 0.32, { bump: grain, strength: 0.15 });
      const tan = real(0xd19a3c, 1, 0.36, { bump: crumple, strength: 0.65, repeat: 1.5 });
      // the painted dish: panels of slightly different white, their seams, rows of rivets and a little age towards the rim
      const paint = document.createElement("canvas");
      paint.width = 1024;
      paint.height = 512;
      const brush = paint.getContext("2d"), chance = mulberry(127);
      for (let ring = 0; ring < 4; ring++)
        for (let k = 0; k < 24; k++) {
          const tone = 196 + Math.floor(chance() * 34);
          brush.fillStyle = `rgb(${tone}, ${tone - 3}, ${tone - 11})`;
          brush.fillRect((k * 1024) / 24, ring * 128, 1024 / 24 + 1, 129);
          brush.strokeStyle = "rgba(60,58,56,0.75)";
          brush.lineWidth = 2;
          brush.strokeRect((k * 1024) / 24, ring * 128, 1024 / 24, 128);
          brush.fillStyle = "rgba(70,66,60,0.8)";
          for (let j = 1; j < 8; j++) brush.fillRect((k * 1024) / 24 + 5, ring * 128 + j * 16, 3, 3);
        }
      for (let i = 0; i < 2600; i++) {
        brush.fillStyle = `rgba(${90 + chance() * 60}, ${70 + chance() * 40}, 40, ${0.05 + chance() * 0.12})`;
        brush.fillRect(chance() * 1024, chance() * 512, 1 + chance() * 6, 1 + chance() * 3);
      }
      const panels = new THREE.CanvasTexture(paint);
      panels.colorSpace = THREE.SRGBColorSpace;
      panels.anisotropy = 8;
      const painted = real(0xffffff, 0.15, 0.42, { bump: grain, strength: 0.2, coat: 0.45, map: panels });
      for (const material of [black, grey, tan]) material.envMapIntensity = 1.75;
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
      const dish = part(new THREE.LatheGeometry(bowl, 96), painted, 0, 0.12, 0);
      const lip = part(new THREE.TorusGeometry(0.62, 0.011, 10, 120).rotateX(Math.PI / 2), grey, 0, 0.29, 0);
      lip.material.envMapIntensity = 1.75;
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
      // thermal blankets of gold foil between the hatches, louvres that let out heat, and the bundles of cable
      for (let k = 1; k < 10; k += 2) {
        const a = ((k + 0.5) / 10) * TAU;
        const blanket = part(new THREE.BoxGeometry(0.13, 0.14, 0.014, 6, 6), tan, Math.sin(a) * 0.256, 0.02, Math.cos(a) * 0.256);
        blanket.rotation.y = a;
        for (let j = -2; j <= 2; j++) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.01), grey);
          slat.position.set(0, j * 0.022, 0.012);
          slat.rotation.x = 0.5;
          if (k % 4 === 1) blanket.add(slat);
        }
      }
      for (const [a, b, c] of [[[0.2, -0.08, 0.16], [0.5, -0.19, 0.2], [0.8, -0.17, 0.2]], [[-0.2, -0.05, 0.1], [-0.3, -0.12, 0.02], [-0.5, -0.12, -0.08]], [[0.1, -0.1, -0.2], [0.25, -0.2, -0.3], [0.32, -0.4, -0.36]]])
        probe.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(...a), V(...b), V(...c)), 24, 0.007, 8), black));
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
      // the Earth, where both set off, and the four giant planets they flew past
      chart.add(line(Array.from({ length: 97 }, (_, i) => V(Math.cos((i / 96) * TAU) * 0.075, 0, Math.sin((i / 96) * TAU) * 0.075)), 0x4a90ff, 0.9));
      const home3 = V(0.053, 0, 0.053);
      const earthDot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 24, 16), new THREE.MeshBasicMaterial({ color: 0x4aa0ff }));
      earthDot.position.copy(home3);
      chart.add(earthDot, ...[[0.13, 0.9, 0xd8b088, 0.022], [0.2, 0.5, 0xe8d0a0, 0.02], [0.3, 2.6, 0x9ae0e8, 0.015], [0.4, 3.4, 0x6a8cff, 0.015]].map(([rad, a, color, size]) => {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 12), new THREE.MeshBasicMaterial({ color }));
        dot.position.set(Math.cos(a) * rad, 0, Math.sin(a) * rad);
        return dot;
      }));
      const earthTag = tag(["Start: the Earth, 1977", "Start: Erde, 1977", "出発:地球 1977年", "Старт: Земята, 1977"], "#8fc4ff", 0.11);
      earthTag.position.set(-0.42, 0.16, 0.2);
      const pointer = line([V(-0.2, 0.13, 0.15), home3], 0x8fc4ff, 0.9);
      const sunTag = tag(["Sun", "Sonne", "太陽", "Слънце"], "#ffd070", 0.095);
      sunTag.position.set(0.3, -0.16, 0.2);
      const goalTags = [["Voyager 1 → star Gliese 445", "Voyager 1 → Stern Gliese 445", "1号 → グリーゼ445", "Вояджър 1 → Глизе 445"], ["Voyager 2 → star Ross 248", "Voyager 2 → Stern Ross 248", "2号 → ロス248", "Вояджър 2 → Рос 248"]].map((words, i) => {
        const sprite = tag(words, i ? "#ffc090" : "#9fd8ff", 0.1);
        sprite.position.set(i ? -0.5 : 0.42, i ? -1.42 : 1.55, 0);
        chart.add(sprite);
        return sprite;
      });
      chart.add(earthTag, pointer, sunTag);
      const routes = [[[0.053, 0, 0.053], [0.45, 0.3, 0.25], [0.75, 1.15, -0.1], 0x7fd0ff, 0x9fd8ff], [[0.053, 0, 0.053], [-0.5, -0.15, 0.35], [-0.8, -1.05, 0.1], 0xffb060, 0xffa070]].map(([a, mid, end, color, star]) => {
        const curve = new THREE.QuadraticBezierCurve3(V(...a), V(...mid), V(...end));
        const way = line(curve.getPoints(80), color, 0.8);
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
        probe.scale.setScalar(lerp(isMobile ? 1.12 : 0.95, 2.7, near));
        probe.position.set(lerp(0.1, 0, near), lerp(0.12, -0.05, near), lerp(0, -0.3, near));
        probe.rotation.set(lerp(0.28, 0.05, near), lerp(-0.7 + c * 0.14, 0, near), lerp(0.06, 0, near));
        set(ringMark, "uPower", 0.6 * smooth(c, 3, 5) * (0.6 + 0.4 * Math.sin(now * 4)) * (1 - near * 0.8));
        disc.rotation.set(lerp(-0.15, -0.95, m), lerp(0.3 * Math.sin(now * 0.35), 0, m), lerp(0, now * 0.5, m));
        // the record above, its cover below, with room between them: they never touch
        disc.scale.setScalar(lerp(0.74, 0.9, m));
        set(song, "uA", m * 0.9);
        cover.position.set(lerp(0, 0.95, m), lerp(-0.92, -1.45, m), lerp(0, -0.6, m));
        cover.rotation.set(-0.15, 0.2 * Math.sin(now * 0.3), 0.05);
        cover.scale.setScalar(0.82);
        disc.position.set(0, lerp(0.58, 0, m), 0);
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
          goalTags[i].material.opacity = smooth(u, 0.2, 0.8);
          goalTags[i].visible = u > 0.05;
        });
        return m > 0.5 ? 2 : stepAt(c, [5, 10, 18, 24, 29, 34]);
      };
    },
  });

  return { einstein, cmb, cosmicweb: web, cartwheel, kepler16, cancri, jupiteraurora, carrington, webb, record };
}

export const MORE_VIEWS = { einsteinside: "einstein", cmbseeds: "cmb", cosmicwebdark: "cosmicweb", cartwheelhit: "cartwheel", kepler16sunset: "kepler16", cancriair: "cancri", jupiterpole: "jupiteraurora", carringtonearth: "carrington", webbfold: "webb", recordplay: "record" };
