// Titan, to land on and to walk about: the plain where the probe Huygens came down on 14 January 2005. From its measurements and pictures: about
// -179 °C, air 1.5 times as dense in pressure as ours and mostly nitrogen, gravity 1.35 m/s² (a seventh of ours), rounded pebbles of water ice a
// few centimetres to 15 cm on damp, dark sand, an orange haze that hides Saturn, a dim Sun, and drainage channels seen on the way down. The lie of
// the land beyond what Huygens saw is drawn, and the scene says so. The walking is in walk.js.
import * as THREE from "three";
import { walkWorld, sign } from "./walk.js";
import { withoutRepeat } from "./worlds/kit.js";

export const TITAN_GRAVITY = 1.352; // m/s²
const REACH = 60; // how far one may walk from the landing place, in metres

const TEXT = {
  en: {
    title: "Titan", back: "← Back", close: "Close", skip: "Skip", jump: "Jump",
    landing: "Landing by parachute, as Huygens did in 2005 …",
    note: "The ground near the probe follows the pictures of Huygens; the land farther off is drawn.",
    move: "Walk: the circle on the left. Look around: drag the picture.",
    jumped: "You jump 3.3 m high! On Earth the same push takes you 46 cm.",
    spots: [
      ["The probe Huygens", "It landed here on 14 January 2005 and kept sending for over an hour. It is the farthest landing ever made."],
      ["Pebbles of ice", "These stones are water ice, rounded as in a river. At −179 °C ice is as hard as rock."],
      ["A dry river bed", "Here liquid has flowed: not water but methane. On Titan it rains methane, rarely but heavily."],
    ],
    signs: ["Huygens", "Stones of ice", "River bed"],
  },
  de: {
    title: "Titan", back: "← Zurück", close: "Schließen", skip: "Überspringen", jump: "Springen",
    landing: "Landung am Fallschirm, wie Huygens 2005 …",
    note: "Der Boden bei der Sonde folgt den Bildern von Huygens; das Land weiter weg ist gezeichnet.",
    move: "Gehen: der Kreis links. Umsehen: am Bild ziehen.",
    jumped: "Du springst 3,3 m hoch! Auf der Erde wären es mit demselben Schwung 46 cm.",
    spots: [
      ["Die Sonde Huygens", "Sie landete hier am 14. Januar 2005 und funkte noch über eine Stunde. So weit draußen ist sonst nie etwas gelandet."],
      ["Steine aus Eis", "Diese Kiesel sind Wassereis, rund geschliffen wie in einem Fluss. Bei −179 °C ist Eis hart wie Fels."],
      ["Ein trockenes Flussbett", "Hier ist etwas geflossen: nicht Wasser, sondern Methan. Auf Titan regnet es Methan, selten, aber heftig."],
    ],
    signs: ["Huygens", "Steine aus Eis", "Flussbett"],
  },
  ja: {
    title: "タイタン", back: "← 戻る", close: "閉じる", skip: "スキップ", jump: "ジャンプ",
    landing: "2005年のホイヘンスと同じくパラシュートで着陸中 …",
    note: "探査機の近くの地面はホイヘンスの画像に基づき、遠くの地形は想像です。",
    move: "歩く:左の丸。見回す:画面をドラッグ。",
    jumped: "3.3 mも跳べます!地球なら同じ力で46 cmです。",
    spots: [
      ["探査機ホイヘンス", "2005年1月14日にここへ着陸し、1時間以上送信しました。最も遠い着陸です。"],
      ["氷の小石", "この石は水の氷で、川で磨かれたように丸い。−179 °Cでは氷は岩のように硬いです。"],
      ["乾いた川床", "流れたのは水ではなくメタンです。タイタンではメタンの雨が降ります。"],
    ],
    signs: ["ホイヘンス", "氷の石", "川床"],
  },
  bg: {
    title: "Титан", back: "← Назад", close: "Затвори", skip: "Пропусни", jump: "Скок",
    landing: "Кацане с парашут, както Хюйгенс през 2005 г. …",
    note: "Почвата край сондата следва снимките на Хюйгенс; далечната местност е нарисувана.",
    move: "Ходене: кръгът вляво. Оглеждане: плъзни картината.",
    jumped: "Скачаш 3,3 м! На Земята със същия отскок щяха да са 46 см.",
    spots: [
      ["Сондата Хюйгенс", "Кацна тук на 14 януари 2005 г. и предаваше повече от час. По-далеч никога нищо не е кацало."],
      ["Камъни от лед", "Тези камъчета са воден лед, заоблени като в река. При −179 °C ледът е твърд като скала."],
      ["Сухо речно корито", "Тук е текло не вода, а метан. На Титан вали метан, рядко, но силно."],
    ],
    signs: ["Хюйгенс", "Камъни от лед", "Корито"],
  },
};

const mulberry = (seed) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (x, z) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};
const smooth = (x, a, b) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// the dry bed winds past the landing place, about 16 m ahead
export const bedDistance = (x, z) => Math.abs(z + 17 + 5 * Math.sin(x / 13) + 2 * Math.sin(x / 4.7));

// the height of the ground: gentle near the probe, the bed sunk into it, hills of ice far off
export function titanGround(x, z) {
  const far = Math.hypot(x, z);
  let h = (noise(x / 9, z / 9) - 0.5) * 0.7 + (noise(x / 2.3, z / 2.3) - 0.5) * 0.14;
  h *= smooth(far, 2, 9);
  h -= 0.8 * (1 - smooth(bedDistance(x, z), 1.2, 4.2));
  const hills = smooth(far, 75, 190);
  h += hills * (noise(x / 55, z / 55) * 26 + noise(x / 17, z / 17) * 7);
  return h;
}

export function keepNear(x, z) {
  const d = Math.hypot(x - 1.4, z + 3.6);
  if (d < 1.1 && d > 1e-6) (x = 1.4 + ((x - 1.4) / d) * 1.1), (z = -3.6 + ((z + 3.6) / d) * 1.1);
  const far = Math.hypot(x, z);
  if (far > REACH) (x *= REACH / far), (z *= REACH / far);
  return [x, z];
}

function canvasMap(n, draw, repeat, colour = true) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  draw(c.getContext("2d", { willReadFrequently: true }), n);
  const map = new THREE.CanvasTexture(c);
  if (colour) map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = 16;
  return map;
}

// damp sand with grit: its colour and its relief (one picture is 4 m wide)
function sandMaps(repeat) {
  const random = mulberry(31);
  const grains = [];
  for (let i = 0; i < 5200; i++) grains.push([random() * 1024, random() * 1024, 1 + Math.pow(random(), 3) * 9, random()]);
  const speck = (g, n, base, tone) => {
    g.fillStyle = base;
    g.fillRect(0, 0, n, n);
    for (const [x, y, r, v] of grains) {
      g.fillStyle = tone(v, r);
      // a grain over the edge comes back in on the other side, so that the picture repeats without a seam
      for (const dx of x < r ? [0, n] : x > n - r ? [0, -n] : [0]) for (const dy of y < r ? [0, n] : y > n - r ? [0, -n] : [0]) {
        g.beginPath();
        g.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        g.fill();
      }
    }
  };
  const map = canvasMap(1024, (g, n) => speck(g, n, "#6e5030", (v) => `rgb(${60 + v * 90}, ${42 + v * 66}, ${24 + v * 40})`), repeat);
  const normalMap = canvasMap(1024, (g, n) => {
    speck(g, n, "#606060", (v, r) => `rgba(${120 + r * 14}, ${120 + r * 14}, ${120 + r * 14}, 0.8)`);
    const from = g.getImageData(0, 0, n, n).data, out = g.createImageData(n, n);
    const at = (x, y) => from[(((y + n) % n) * n + ((x + n) % n)) * 4] / 255;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const dx = (at(x - 2, y) - at(x + 2, y)) * 1.6, dy = (at(x, y + 2) - at(x, y - 2)) * 1.6, d = Math.hypot(dx, dy, 1);
        out.data.set([128 + (127 * dx) / d, 128 + (127 * dy) / d, 128 + 127 / d, 255], (y * n + x) * 4);
      }
    g.putImageData(out, 0, 0);
  }, repeat, false);
  return { map, normalMap };
}

function land() {
  const size = 560, parts = 420;
  const geometry = new THREE.PlaneGeometry(size, size, parts, parts).rotateX(-Math.PI / 2);
  const at = geometry.attributes.position, colours = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i);
    at.setY(i, titanGround(x, z));
    const bed = 1 - smooth(bedDistance(x, z), 1.5, 4);
    const patch = 0.75 + noise(x / 7, z / 7) * 0.5;
    const icy = smooth(Math.hypot(x, z), 90, 200) * 0.25;
    colours.set([patch * (1 - 0.55 * bed) + icy, patch * (1 - 0.58 * bed) + icy, patch * (1 - 0.6 * bed) + icy], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  const ground = new THREE.Mesh(geometry, withoutRepeat(new THREE.MeshStandardMaterial({ ...sandMaps(size / 4), vertexColors: true, roughness: 0.92, metalness: 0 })));
  ground.receiveShadow = true;
  return ground;
}

// rounded stones of ice: a few shapes, each many times
function pebbles(count, near, farOff, small, big, seed) {
  const random = mulberry(seed);
  const shape = new THREE.IcosahedronGeometry(1, 3);
  const at = shape.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(at, i);
    v.multiplyScalar(0.82 + noise(v.x * 2.1 + seed, v.y * 2.1 + v.z) * 0.38);
    at.setXYZ(i, v.x, v.y, v.z);
  }
  shape.computeVertexNormals();
  const stones = new THREE.InstancedMesh(shape, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.02 }), count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const a = random() * Math.PI * 2, d = near + Math.pow(random(), 1.7) * (farOff - near);
    const x = Math.cos(a) * d, z = Math.sin(a) * d, s = small + Math.pow(random(), 2.5) * (big - small);
    q.setFromEuler(e.set(random() * 0.5, random() * 6.3, random() * 0.5));
    m.compose(new THREE.Vector3(x, titanGround(x, z) - s * 0.15, z), q, new THREE.Vector3(s, s * (0.45 + random() * 0.25), s * (0.7 + random() * 0.5)));
    stones.setMatrixAt(i, m);
    const v = 0.3 + random() * 0.32;
    stones.setColorAt(i, c.setRGB(v * 1.25, v * 1.02, v * 0.74));
  }
  stones.castShadow = stones.receiveShadow = true;
  return stones;
}

// the probe as it lies there: the drum of the descent module with its instruments, the parachute spread behind it
function huygens() {
  const group = new THREE.Group();
  const mat = (o) => new THREE.MeshStandardMaterial(o);
  const gold = mat({ color: 0xc9a050, roughness: 0.38, metalness: 0.85 });
  const white = mat({ color: 0xd9d4c8, roughness: 0.5, metalness: 0.3 });
  const dark = mat({ color: 0x35332f, roughness: 0.6, metalness: 0.6 });
  const add = (geometry, material, x, y, z, parent = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const probe = new THREE.Group();
  const bowl = [[0.001, 0], [0.32, 0.03], [0.55, 0.13], [0.65, 0.27], [0.65, 0.36]].map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.LatheGeometry(bowl, 64), gold, 0, 0, 0, probe).material.side = THREE.DoubleSide;
  add(new THREE.CylinderGeometry(0.64, 0.65, 0.07, 64), white, 0, 0.39, 0, probe);
  add(new THREE.TorusGeometry(0.645, 0.022, 10, 64).rotateX(Math.PI / 2), dark, 0, 0.36, 0, probe);
  for (const [x, z, r, h, material] of [[-0.25, -0.15, 0.13, 0.12, white], [0.22, 0.18, 0.1, 0.18, gold], [0.28, -0.25, 0.08, 0.09, dark], [-0.12, 0.3, 0.07, 0.22, white], [0.02, -0.02, 0.17, 0.08, dark]])
    add(new THREE.CylinderGeometry(r, r, h, 32), material, x, 0.42 + h / 2, z, probe);
  add(new THREE.BoxGeometry(0.22, 0.1, 0.16), gold, -0.32, 0.47, 0.18, probe);
  add(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 8), dark, 0.42, 0.68, 0.08, probe);
  probe.position.set(1.4, 0.02, -3.6);
  probe.rotation.set(0.07, 0.4, -0.05);
  group.add(probe);
  // the parachute: cloth in folds on the ground, in gores of two colours, and its lines back to the probe
  const cloth = new THREE.CircleGeometry(2.1, 72, 0, Math.PI * 2).rotateX(-Math.PI / 2);
  const p = cloth.attributes.position, colours = new Float32Array(p.count * 3);
  const cx = 5.6, cz = -7.4;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), d = Math.hypot(x, z);
    const fold = d * (0.16 * Math.abs(Math.sin(a * 6 + d * 2)) + 0.3 * noise(x * 1.7, z * 1.7));
    const gx = cx + x * (0.75 + 0.25 * noise(a * 2, 3)), gz = cz + z * 0.6;
    p.setXYZ(i, gx, titanGround(gx, gz) + 0.04 + fold * 0.3, gz);
    const gore = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 16) % 2;
    colours.set(gore ? [0.75, 0.32, 0.1] : [0.85, 0.82, 0.74], i * 3);
  }
  cloth.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  cloth.computeVertexNormals();
  add(cloth, mat({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), 0, 0, 0);
  const lines = [];
  for (let k = 0; k < 8; k++) lines.push(new THREE.Vector3(1.5, 0.4, -3.7), new THREE.Vector3(cx - 1.4 + k * 0.28, titanGround(cx, cz) + 0.2, cz + 1.1 - Math.abs(k - 3.5) * 0.1));
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines), new THREE.LineBasicMaterial({ color: 0x3a2a18 })));
  return group;
}

// the orange haze all round, thicker and darker towards the horizon, the Sun only a pale smudge behind it
const SKY = {
  vertexShader: "varying vec3 vDir; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vDir = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `
    uniform vec3 uSun; uniform float uTime; varying vec3 vDir;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec3 d = normalize(vDir);
      float y = max(d.y, 0.0);
      vec3 col = mix(vec3(0.53, 0.33, 0.15), vec3(0.72, 0.47, 0.2), smoothstep(0.0, 0.14, y));
      col = mix(col, vec3(0.42, 0.24, 0.1), smoothstep(0.25, 1.0, y));
      vec2 p = d.xz / (y + 0.18);
      float haze = noise(p * 0.9 + uTime * 0.006) * 0.6 + noise(p * 2.7 - uTime * 0.004) * 0.3 + noise(p * 7.0) * 0.1;
      col *= 0.86 + 0.28 * haze * smoothstep(0.02, 0.2, y);
      float a = acos(clamp(dot(d, uSun), -1.0, 1.0));
      col += vec3(1.0, 0.78, 0.45) * (exp(-a * 5.0) * 0.22 + exp(-a * 22.0) * 0.3 * (0.5 + haze));
      gl_FragColor = vec4(col, 1.0);
    }`,
};

function build(tx, { renderer, scene, camera, phone }) {
  renderer.toneMappingExposure = 1.05;
  camera.far = 2000;
  const sun = new THREE.Vector3(-0.35, 0.55, -0.76).normalize();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 48, 32),
    new THREE.ShaderMaterial({ uniforms: { uSun: { value: sun }, uTime: { value: 0 } }, ...SKY, side: THREE.BackSide, depthWrite: false })
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);
  scene.fog = new THREE.FogExp2(0x87542a, 0.0085);

  scene.add(new THREE.HemisphereLight(0xffc888, 0x5a3818, 1.9));
  const light = new THREE.DirectionalLight(0xffcf90, 1.15);
  light.position.copy(sun).multiplyScalar(60);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(phone ? 1024 : 2048);
  Object.assign(light.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 140 });
  light.shadow.bias = -0.0005;
  light.shadow.radius = 4;
  scene.add(light);

  scene.add(land(), huygens());
  scene.add(pebbles(phone ? 1300 : 2400, 0.8, 22, 0.025, 0.11, 3));
  scene.add(pebbles(phone ? 350 : 700, 3, 70, 0.07, 0.24, 8));
  scene.add(pebbles(60, 12, 120, 0.3, 1.4, 17));

  // drizzle hangs as fine dust in the air
  const random = mulberry(77), motes = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i++) motes.set([random() * 30 - 15, random() * 6, random() * 30 - 15], i * 3);
  const air = new THREE.BufferGeometry();
  air.setAttribute("position", new THREE.BufferAttribute(motes, 3));
  const dust = new THREE.Points(air, new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.015, transparent: true, opacity: 0.45, depthWrite: false }));
  dust.frustumCulled = false;
  scene.add(dust);

  const marks = [[0.2, -2.4, 2.4], [-7, -3, 3], [-2, -13, 4]].map(([x, z, reach], i) => {
    const y = titanGround(x, z);
    if (i) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0x9aa0aa, metalness: 0.8, roughness: 0.4 }));
      post.position.set(x, y + 0.55, z);
      scene.add(post);
    }
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.33), new THREE.MeshBasicMaterial({ map: sign(tx.signs[i]), transparent: true, fog: false }));
    board.position.set(x, y + (i ? 1.3 : 1.55), z);
    board.lookAt(0, y + 1.5, 6);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7dd8ff, transparent: true, opacity: 0.7, depthWrite: false }));
    ring.position.set(x, y + 0.09, z + 0.6);
    scene.add(board, ring);
    return { x, z, reach, ring };
  });

  return {
    marks,
    keep: keepNear,
    ground: titanGround,
    update(dt, now, rig) {
      sky.material.uniforms.uTime.value = now;
      dust.position.set(rig.position.x, titanGround(rig.position.x, rig.position.z) - (now * 0.05) % 1, rig.position.z);
    },
  };
}

export function openTitanLand(lang, opts = {}) {
  const tx = TEXT[lang] ?? TEXT.en;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  return walkWorld(
    { id: "titan-land", tx, gravity: TITAN_GRAVITY, speed: 2.4, path: [V(40, 170, 120), V(0, 30, 34), V(0, 0, 4)], look: [V(0, 0, -10), V(0.8, 0.6, -5)], pitch: -0.14, build: (ctx) => build(tx, ctx) },
    opts
  );
}
