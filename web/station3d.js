// The space station in 3D, over the Earth: the Earth is the real size (6,371 km) at the real distance (the height of the orbit), with the photo map of
// the day side, the city lights of the night side, clouds that are lit by the Sun, a thin blue band of air at the edge, and sunrise and sunset
// as the station goes round. The station is built step by step with a guide (truss and node, solar wings and batteries, living and laboratory
// modules, radiators, docking ports and robot arm, people); the parts fly in from far. At the end a test: four orbits in fast motion, with the
// shadow of the Earth, and the battery shows whether the power lasts. Sizes are real: the truss of the ISS is 109 m long, a solar wing 35 m.
import { memWatch } from "./memlog.js";
import { closableMessage } from "./msgclose.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { sunBall } from "./sunball.js";
import { chapters, startLevel } from "./workshop-kit.js";
import { missionButton } from "./hub.js";
import { peeks } from "./peeks.js";
import { peekText } from "./peektext.js";
import { onPress } from "./presspick.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { foilTexture, plainTexture, solarTexture, labelTexture } from "./workshop3d.js";
import { stationWidget, analyse, WING } from "./stationsim.js";
import { readAloud, stopReading, readToggle } from "./speak.js";
import { diveIntro, mapGate } from "./dive-intro.js";

const TEXT = {
  en: {
    title: "Space station",
    skip: "Skip the flight",
    close: "Close",
    guide: "Building guide",
    step: "Step",
    prev: "Back",
    next: "Next",
    last: "Done",
    sun: "in sunlight",
    shadow: "in the Earth's shadow",
    testOrbit: (o, n, kw, pct, sh) => `Orbit ${o} of ${n} · ${sh} · wings ${kw} kW · battery ${pct} %`,
    blackout: (o) => `Blackout in orbit ${o}: the battery is empty in the shadow and the station goes dark. See the lines in the panel.`,
    survived: (n, pct) => `The station lived through ${n} orbits. The battery was down to ${pct} % at its lowest.`,
    steps: [
      ["Truss and node", "The truss is the long frame that carries everything: the solar wings, the radiators and the batteries sit on it. The ISS truss is 109 m long, as long as a football pitch. In the middle is the node, a hub with hatches on all sides, and the cupola, a dome of windows that looks down on the Earth."],
      ["Wings and batteries", "Eight huge solar wings, each 35 m long, make the power. They turn to follow the Sun: one joint turns them round the truss, another turns each wing. 16 times a day the station flies into the shadow of the Earth, for up to 36 minutes, and then the batteries on the truss take over."],
      ["Habitat and lab modules", "Pressurised tubes where people live and work. Inside the air is as thick as on Earth, outside there is none. Living modules hold beds, a kitchen and the machines that clean the air. In the laboratories researchers study how things grow, burn and heal when nothing falls. Each module weighs about 15 tonnes."],
      ["Radiators", "Every watt of power ends as heat, and in space heat can only leave as light: infrared radiation. Ammonia in pipes carries the heat from the modules to the big white radiators, which glow it away into space. They are white so that they do not take up the heat of the Sun."],
      ["Docking ports and arm", "Ships arrive at the docking ports: capsules bring people, cargo ships bring food and equipment. The robot arm is 17.6 m long and moves cargo and even astronauts at its tip. It can walk end over end along the truss."],
      ["People and the test", "The crew lives in microgravity: everything floats. They orbit the Earth at 7.7 km a second. Now press the test: four orbits run fast, with sunlight and the shadow of the Earth, and you see whether the power lasts."],
    ],
  },
  de: {
    title: "Raumstation",
    skip: "Flug überspringen",
    close: "Schließen",
    guide: "Bauanleitung",
    step: "Schritt",
    prev: "Zurück",
    next: "Weiter",
    last: "Fertig",
    sun: "im Sonnenlicht",
    shadow: "im Erdschatten",
    testOrbit: (o, n, kw, pct, sh) => `Umlauf ${o} von ${n} · ${sh} · Flügel ${kw} kW · Batterie ${pct} %`,
    blackout: (o) => `Stromausfall im Umlauf ${o}: Die Batterie ist im Schatten leer und die Station wird dunkel. Sieh dir die Zeilen im Feld an.`,
    survived: (n, pct) => `Die Station hat ${n} Umläufe überstanden. Die Batterie war am tiefsten Punkt bei ${pct} %.`,
    steps: [
      ["Gerüst und Knoten", "Der Gitterträger ist das lange Gerüst, das alles trägt: Die Solarflügel, die Radiatoren und die Batterien sitzen auf ihm. Der Träger der ISS ist 109 m lang, so lang wie ein Fußballfeld. In der Mitte ist der Knoten, ein Verteiler mit Luken auf allen Seiten, und die Cupola, eine Kuppel aus Fenstern, die auf die Erde hinabschaut."],
      ["Solarflügel, Batterien", "Acht riesige Solarflügel, jeder 35 m lang, machen den Strom. Sie drehen sich mit der Sonne: Ein Gelenk dreht sie um den Träger, ein anderes dreht jeden Flügel. 16-mal am Tag fliegt die Station in den Schatten der Erde, bis zu 36 Minuten lang, und dann übernehmen die Batterien am Träger."],
      ["Wohn- und Labormodule", "Röhren unter Druck, in denen Menschen leben und arbeiten. Innen ist die Luft so dicht wie auf der Erde, außen gibt es keine. Die Wohnmodule haben Betten, eine Küche und die Geräte, die die Luft reinigen. In den Laboren erforschen Menschen, wie Dinge wachsen, brennen und heilen, wenn nichts fällt. Jedes Modul wiegt etwa 15 Tonnen."],
      ["Radiatoren", "Jedes Watt Strom endet als Wärme, und im Weltraum kann Wärme nur als Licht abgegeben werden: als Infrarotstrahlung. Ammoniak in Rohren trägt die Wärme von den Modulen zu den großen weißen Radiatoren, die sie in den Weltraum strahlen. Sie sind weiß, damit sie die Wärme der Sonne nicht aufnehmen."],
      ["Andocken und Roboterarm", "An den Andockstutzen kommen die Schiffe an: Kapseln bringen Menschen, Frachter bringen Essen und Geräte. Der Roboterarm ist 17,6 m lang und bewegt Fracht und sogar Astronauten an seiner Spitze. Er kann sich Hand über Hand am Träger entlang bewegen."],
      ["Menschen und Test", "Die Besatzung lebt in Schwerelosigkeit: Alles schwebt. Sie umrundet die Erde mit 7,7 km in der Sekunde. Starte jetzt den Test: Vier Umläufe laufen im Zeitraffer, mit Sonnenlicht und Erdschatten, und du siehst, ob der Strom reicht."],
    ],
  },
  ja: {
    title: "宇宙ステーション",
    skip: "飛行をスキップ",
    close: "閉じる",
    guide: "組み立てガイド",
    step: "ステップ",
    prev: "戻る",
    next: "次へ",
    last: "完了",
    sun: "日なた",
    shadow: "地球の影の中",
    testOrbit: (o, n, kw, pct, sh) => `${o}周目 / ${n}周 · ${sh} · パドル ${kw} kW · バッテリー ${pct} %`,
    blackout: (o) => `${o}周目に停電:影の中でバッテリーが空になり、ステーションは真っ暗になります。パネルの行を見てください。`,
    survived: (n, pct) => `ステーションは${n}周もちました。バッテリーは最も低いときで ${pct} % でした。`,
    steps: [
      ["トラスとノード", "トラスは全部を支える長い骨組みで、太陽電池パドル、ラジエーター、バッテリーがその上にあります。ISSのトラスは長さ109 mで、サッカー場ほどあります。中央のノードはどの方向にも出入口のあるハブで、キューポラは地球を見下ろす窓のドームです。"],
      ["パドルとバッテリー", "8枚の大きな太陽電池パドルは、それぞれ長さ35 mで、電力をつくります。太陽を追って動きます。1つの関節でトラスのまわりを回り、もう1つの関節で各パドルが向きを変えます。1日に16回、ステーションは地球の影に入り、最長36分間続きます。そのときはトラスのバッテリーが引き受けます。"],
      ["居住・実験モジュール", "人が暮らして働く、圧力をかけた筒です。中の空気は地球と同じ濃さで、外には空気がありません。居住モジュールには、ベッド、キッチン、空気をきれいにする装置があります。実験室では、物が落ちないとき、どう育ち、燃え、治るかを研究者が調べます。モジュール1つの重さは約15トンです。"],
      ["ラジエーター", "電力はすべて最後には熱になり、宇宙では熱は光、つまり赤外線としてしか出ていけません。パイプの中のアンモニアがモジュールの熱を大きな白いラジエーターへ運び、そこから宇宙へ放ちます。白いのは、太陽の熱を吸わないためです。"],
      ["ドッキングポートとアーム", "船はドッキングポートに到着します。カプセルは人を、貨物船は食料と装置を運びます。ロボットアームは長さ17.6 mで、貨物や、先端に乗った宇宙飛行士まで動かします。トラスに沿って手を持ちかえるように歩けます。"],
      ["人とテスト", "クルーは微小重力で暮らし、すべてがふわふわ浮きます。秒速7.7 kmで地球を回っています。さあテストを押してください。4周が日なたと地球の影つきで早送りで進み、電力がもつかどうか分かります。"],
    ],
  },
  bg: {
    title: "Космическа станция",
    skip: "Пропусни полета",
    close: "Затвори",
    guide: "Ръководство за изграждане",
    step: "Стъпка",
    prev: "Назад",
    next: "Напред",
    last: "Готово",
    sun: "на слънце",
    shadow: "в сянката на Земята",
    testOrbit: (o, n, kw, pct, sh) => `Обиколка ${o} от ${n} · ${sh} · крила ${kw} kW · батерия ${pct} %`,
    blackout: (o) => `Спиране на тока в обиколка ${o}: батерията е празна в сянката и станцията потъва в мрак. Виж редовете в панела.`,
    survived: (n, pct) => `Станцията издържа ${n} обиколки. Батерията падна най-ниско до ${pct} %.`,
    steps: [
      ["Ферма и възел", "Фермата е дългата рамка, която носи всичко: слънчевите крила, радиаторите и батериите стоят на нея. Фермата на МКС е дълга 109 m, колкото футболно игрище. В средата е възелът, разпределител с люкове от всички страни, и куполът (Cupola), купол от прозорци, който гледа надолу към Земята."],
      ["Крила и батерии", "Осем огромни слънчеви крила, всяко дълго 35 m, правят тока. Те се въртят след Слънцето: една става ги върти около фермата, друга върти всяко крило. 16 пъти на ден станцията влиза в сянката на Земята, до 36 минути, и тогава батериите на фермата поемат."],
      ["Жилищни и лабораторни модули", "Тръби под налягане, в които хората живеят и работят. Вътре въздухът е гъст като на Земята, отвън няма въздух. Жилищните модули имат легла, кухня и уредите, които чистят въздуха. В лабораториите изследователите проучват как нещата растат, горят и зарастват, когато нищо не пада. Всеки модул тежи около 15 тона."],
      ["Радиатори", "Всеки ват ток свършва като топлина, а в космоса топлината може да излезе само като светлина: инфрачервено лъчение. Амоняк в тръби пренася топлината от модулите към големите бели радиатори, които я излъчват в космоса. Те са бели, за да не поемат топлината на Слънцето."],
      ["Скачване и роботизирана ръка", "Корабите пристигат при скачващите възли: капсулите носят хора, товарните кораби носят храна и оборудване. Роботизираната ръка е дълга 17,6 m и мести товари и дори астронавти на върха си. Тя може да „върви“ с хващане ръка след ръка по фермата."],
      ["Хората и тестът", "Екипажът живее в микрогравитация: всичко се носи. Той обикаля Земята със 7,7 km в секунда. Сега натисни теста: четири обиколки минават бързо, със слънце и сянка на Земята, и ще видиш дали токът стига."],
    ],
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;

const ease = (t) => t * t * (3 - 2 * t);
export const R_EARTH = 6371000;
const bx = (w, h, d, material, x = 0, y = 0, z = 0, parent = null) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent?.add(m);
  return m;
};
const cyl = (r, h, material, x = 0, y = 0, z = 0, parent = null, seg = 24, r2 = r) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent?.add(m);
  return m;
};
const ball = (r, material, x = 0, y = 0, z = 0, parent = null, seg = 20) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent?.add(m);
  return m;
};
// a cylinder along x
const xcyl = (r, len, material, x, y, z, parent, seg = 32, r2 = r) => {
  const m = cyl(r, len, material, x, y, z, parent, seg, r2);
  m.rotation.z = Math.PI / 2;
  return m;
};

// panels of a module: light grey plates with seams and rivets (colour and bump)
// panels of a module: plates in slightly different greys with seams, rivets, scuffs and soot streaks. Colour, bump and roughness are drawn from one layout
function panelMaps() {
  const S = 1024;
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    return [c, c.getContext("2d")];
  };
  const [cc, g] = mk();
  const [cb, b] = mk();
  const [cr, r] = mk();
  g.fillStyle = "#c4c7ca";
  g.fillRect(0, 0, S, S);
  b.fillStyle = "#808080";
  b.fillRect(0, 0, S, S);
  r.fillStyle = "#6a6a6a";
  r.fillRect(0, 0, S, S);
  const cols = 4;
  const rows = 2;
  const pw = S / cols;
  const ph = S / rows;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const tone = 190 + Math.random() * 26;
      g.fillStyle = `rgb(${tone},${tone + 2},${tone + 5})`;
      g.fillRect(i * pw, j * ph, pw, ph);
      const lift = Math.random() * 14;
      b.fillStyle = `rgb(${128 + lift},${128 + lift},${128 + lift})`;
      b.fillRect(i * pw, j * ph, pw, ph);
      const rough = 90 + Math.random() * 70;
      r.fillStyle = `rgb(${rough},${rough},${rough})`;
      r.fillRect(i * pw, j * ph, pw, ph);
    }
  // fine brushed grain
  for (let n = 0; n < 9000; n++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const l = 6 + Math.random() * 40;
    const v = 150 + Math.random() * 90;
    g.fillStyle = `rgba(${v},${v},${v + 3},0.14)`;
    g.fillRect(x, y, l, 1);
    b.fillStyle = `rgba(${Math.random() < 0.5 ? 0 : 255},0,0,0.05)`;
    b.fillRect(x, y, l, 1);
  }
  // soot and streaks running downwards from the seams
  for (let n = 0; n < 60; n++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const h = 40 + Math.random() * 160;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "rgba(60,58,54,0.22)");
    gr.addColorStop(1, "rgba(60,58,54,0)");
    g.fillStyle = gr;
    g.fillRect(x, y, 2 + Math.random() * 6, h);
  }
  // scuffs
  for (let n = 0; n < 220; n++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    g.strokeStyle = `rgba(${Math.random() < 0.5 ? "250,250,250" : "70,72,76"},${0.15 + Math.random() * 0.25})`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 14);
    g.stroke();
    r.strokeStyle = "rgba(40,40,40,0.5)";
    r.beginPath();
    r.moveTo(x, y);
    r.lineTo(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 14);
    r.stroke();
  }
  // seams (a groove with a light edge) and double rows of rivets
  for (let i = 0; i <= cols; i++) {
    const x = i * pw;
    for (const [ctx, dark, light] of [[g, "rgba(40,44,50,0.85)", "rgba(255,255,255,0.35)"], [b, "rgba(0,0,0,0.9)", "rgba(255,255,255,0.7)"]]) {
      ctx.fillStyle = dark;
      ctx.fillRect(x - 2, 0, 4, S);
      ctx.fillStyle = light;
      ctx.fillRect(x + 2, 0, 1.5, S);
    }
    for (let y = 8; y < S; y += 16) for (const dx of [-9, 9]) {
      b.fillStyle = "rgba(255,255,255,0.95)";
      b.beginPath();
      b.arc(x + dx, y, 2, 0, 7);
      b.fill();
      g.fillStyle = "rgba(90,94,100,0.9)";
      g.beginPath();
      g.arc(x + dx, y, 1.6, 0, 7);
      g.fill();
    }
  }
  for (let j = 0; j <= rows; j++) {
    const y = j * ph;
    for (const [ctx, dark, light] of [[g, "rgba(40,44,50,0.85)", "rgba(255,255,255,0.35)"], [b, "rgba(0,0,0,0.9)", "rgba(255,255,255,0.7)"]]) {
      ctx.fillStyle = dark;
      ctx.fillRect(0, y - 2, S, 4);
      ctx.fillStyle = light;
      ctx.fillRect(0, y + 2, S, 1.5);
    }
  }
  const tex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  return { map: tex(cc, true), bump: tex(cb, false), rough: tex(cr, false) };
}
function radiatorTexture() {
  return plainTexture((g, S) => {
    g.fillStyle = "#eceae6";
    g.fillRect(0, 0, S, S);
    g.strokeStyle = "rgba(120,124,130,0.8)";
    g.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      g.beginPath();
      g.moveTo((i * S) / 8, 0);
      g.lineTo((i * S) / 8, S);
      g.stroke();
    }
    g.strokeStyle = "rgba(150,154,160,0.5)";
    g.lineWidth = 1;
    for (let i = 0; i < 40; i++) {
      g.beginPath();
      g.moveTo(0, (i * S) / 40);
      g.lineTo(S, (i * S) / 40);
      g.stroke();
    }
  }, 256, 1);
}

// ---------------------------------------------------------------- the Earth
const NOISE_GLSL = `
float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n31(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm3(vec3 p){ float s = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { s += a * n31(p); p *= 2.03; a *= 0.5; } return s; }
`;
export function makeEarth(loader, sunUniform, hi) {
  const root = new THREE.Group(); // rotates with the orbit
  const surfaceHolder = new THREE.Group(); // spins with the Earth
  root.add(surfaceHolder);
  const geo = new THREE.SphereGeometry(R_EARTH, 192, 128);
  const uSunView = { value: new THREE.Vector3(1, 0, 0) };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, emissive: 0x000000, emissiveIntensity: 1.0 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSunView = uSunView;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLocalP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocalP = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vLocalP;\nuniform vec3 uSunView;\n${NOISE_GLSL}`)
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        #ifdef USE_MAP
          // the photo of the Earth is blurred when seen from 400 km (one pixel is about 5 km): the edges are sharpened a little
          vec2 ts = 1.0 / vec2(textureSize(map, 0));
          vec3 blurred = 0.25 * (texture2D(map, vMapUv + vec2(ts.x * 1.5, 0.0)).rgb + texture2D(map, vMapUv - vec2(ts.x * 1.5, 0.0)).rgb + texture2D(map, vMapUv + vec2(0.0, ts.y * 1.5)).rgb + texture2D(map, vMapUv - vec2(0.0, ts.y * 1.5)).rgb);
          diffuseColor.rgb = clamp(diffuseColor.rgb + (sampledDiffuseColor.rgb - blurred) * 1.3, 0.0, 1.0);
        #endif
        float fine = fbm3(normalize(vLocalP) * 900.0) * 0.65 + fbm3(normalize(vLocalP) * 3300.0) * 0.35;
        // on land finer grain still (fields, woods, rock: 450 m and 100 m), where the photo has none
        float landM = 1.0 - smoothstep(0.0, 0.07, diffuseColor.b - diffuseColor.r) * (1.0 - smoothstep(0.5, 0.8, diffuseColor.g + diffuseColor.r));
        float finer = fbm3(normalize(vLocalP) * 14000.0) * 0.6 + fbm3(normalize(vLocalP) * 60000.0) * 0.4;
        diffuseColor.rgb *= 0.74 + 0.52 * fine;
        diffuseColor.rgb *= mix(1.0, 0.62 + 0.76 * finer, landM * 0.85);
        vec3 dc = diffuseColor.rgb;`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `float roughnessFactor = roughness;
        float oceanM = smoothstep(0.0, 0.07, dc.b - dc.r) * (1.0 - smoothstep(0.5, 0.8, dc.g + dc.r));
        roughnessFactor = mix(0.9, 0.1, oceanM);`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#ifdef USE_EMISSIVEMAP
          vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
          float nightF = 1.0 - smoothstep(-0.2, 0.04, dot(normalize(vNormal), uSunView));
          float lampNoise = 0.55 + 0.9 * fbm3(normalize(vLocalP) * 1400.0);
          totalEmissiveRadiance *= emissiveColor.rgb * nightF * lampNoise * vec3(1.0, 0.72, 0.38) * 7.0;
          totalEmissiveRadiance += vec3(0.006, 0.012, 0.03) * nightF;
        #endif`
      );
  };
  const earth = new THREE.Mesh(geo, mat);
  earth.rotation.y = 0; // the poles lie along y
  surfaceHolder.add(earth);
  loader.load(hi ? "textures/earth_day_8k.jpg" : "textures/earth_day_4k.jpg", (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    mat.map = t;
    mat.needsUpdate = true;
  });
  loader.load(hi ? "textures/earth_lights_8k.jpg" : "textures/earth_lights_4k.jpg", (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    mat.emissiveMap = t;
    mat.emissive.set(0xffffff);
    mat.needsUpdate = true;
  });
  // clouds: the photo map for where they are, noise for the fine shapes, lit by the Sun
  const cloudMap = { value: null };
  loader.load("textures/earth_clouds.jpg", (t) => {
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 8;
    cloudMap.value = t;
  });
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(R_EARTH + 16000, 128, 96),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8, // never fights with the ground under it (flicker far away)
      uniforms: { uMap: cloudMap, uSun: sunUniform },
      vertexShader: "varying vec3 vN; varying vec2 vUv; varying vec3 vL; void main(){ vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uSun; varying vec3 vN; varying vec2 vUv; varying vec3 vL;
      ${NOISE_GLSL}
      void main(){
        vec3 P = normalize(vL);
        float c = texture2D(uMap, vUv).r;
        float d = fbm3(P * 110.0);
        float cov = c * 1.2 + (d - 0.5) * 0.95 - 0.06;
        float m = smoothstep(0.34, 0.72, cov);
        vec3 N = normalize(vN);
        float dif = max(dot(N, uSun), 0.0);
        float lit = 0.025 + pow(dif, 0.75) * 1.25;
        vec3 col = vec3(1.0, 0.99, 0.97) * lit * mix(0.82, 1.0, d);
        gl_FragColor = vec4(col, m * 0.93);
      }`.replace("float c = uMap == sampler2D(0) ? 0.0 : 0.0;\n        c = texture2D(uMap, vUv).r;", "float c = texture2D(uMap, vUv).r;"),
    })
  );
  clouds.renderOrder = 2;
  surfaceHolder.add(clouds);
  // the thin blue band of air at the edge, brighter on the side of the Sun, orange at sunrise and sunset
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(R_EARTH + 85000, 128, 96),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uSun: sunUniform },
      vertexShader: "varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform vec3 uSun; varying vec3 vW; varying vec3 vN;
      void main(){
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vW);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float rim = pow(1.0 - ndv, 2.4);
        float s = dot(N, uSun);
        float sunF = clamp(s * 0.8 + 0.42, 0.0, 1.0);
        vec3 col = mix(vec3(0.08, 0.28, 0.95), vec3(0.55, 0.78, 1.0), pow(1.0 - ndv, 8.0));
        float band = smoothstep(-0.12, 0.2, s) * (1.0 - smoothstep(0.2, 0.55, s));
        col += vec3(1.0, 0.42, 0.12) * band * pow(1.0 - ndv, 4.0) * 1.6;
        float a = rim * sunF;
        gl_FragColor = vec4(col * a * 2.6, a);
      }`,
    })
  );
  air.renderOrder = 3;
  root.add(air);
  return { root, surfaceHolder, uSunView, air, mat };
}

// the reflections in the metal: black space, the bright Earth below, a very bright Sun
export function spaceEnv(renderer, sunDir) {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.SphereGeometry(100, 24, 12), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide })));
  const earthBelow = new THREE.Mesh(new THREE.CircleGeometry(100, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.22, 0.4, 0.8) }));
  earthBelow.rotation.x = -Math.PI / 2;
  earthBelow.position.y = -18;
  room.add(earthBelow);
  const sunPlate = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(80, 74, 66), side: THREE.DoubleSide }));
  sunPlate.position.copy(sunDir).multiplyScalar(80);
  sunPlate.lookAt(0, 0, 0);
  room.add(sunPlate);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(room, 0.02).texture;
  pm.dispose();
  return env;
}

// ---------------------------------------------------------------- the open scene
export function openStationIsland(lang, store, onClose = null, opts = {}) {
  const tx = textOf(lang);
  const steps = tx.steps;
  const reducedMotion = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const DEV = /[?&]dev(&|$)/.test(location.search);

  const root = document.createElement("div");
  root.className = "island";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", tx.title);
  const view = document.createElement("div");
  view.className = "island-view";
  const fade = document.createElement("div");
  fade.className = "island-fade";
  fade.style.background = "#000";
  fade.style.opacity = "1";
  const bar = document.createElement("div");
  bar.className = "island-bar";
  const title = document.createElement("strong");
  title.textContent = tx.title;
  const skip = document.createElement("button");
  skip.type = "button";
  skip.className = "island-skip";
  skip.textContent = tx.skip;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "island-close";
  close.textContent = "×";
  close.setAttribute("aria-label", tx.close);
  bar.append(title, skip, close);
  const panel = document.createElement("div");
  panel.className = "island-panel";
  const message = document.createElement("div");
  message.className = "island-msg";
  closableMessage(message, lang);
  message.hidden = true;
  message.setAttribute("role", "status");
  view.append(fade, bar, message);
  root.append(view, panel);
  if (opts.go) {
    // from the map: invisible until the hall is ready and the map has dived to the height where the picture melts in (mapGate)
    root.style.opacity = "0";
    root.style.transition = "opacity 1.1s ease-in-out";
  } else if (!opts.quick) {
    // the picture melts in over the map, with no cut
    root.style.opacity = "0";
    root.style.transition = "opacity 0.9s ease-in-out";
    requestAnimationFrame(() => requestAnimationFrame(() => (root.style.opacity = "1")));
  }
  document.body.append(root);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  const stopMem = memWatch("station", renderer);
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(48, 1, 4, 4e7);
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(2, 2) }); // a depth texture gives 24 bits of depth: the clouds and the ground are 16 km apart in a view that is 400 km deep
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(2, 2), 0.5, 0.6, 2.2));
  composer.addPass(new OutputPass());
  const resize = () => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(view);

  // ---- the Sun in the frame of the station: it goes round once an orbit (psi = 0: directly overhead; psi = 180°: below the Earth)
  const BETA = (25 * Math.PI) / 180;
  const sunDir = new THREE.Vector3();
  const sunUniform = { value: new THREE.Vector3(1, 0, 0) };
  const sunAt = (psi) => sunDir.set(-Math.sin(psi) * Math.cos(BETA), Math.cos(psi) * Math.cos(BETA), Math.sin(BETA)).normalize();
  let psi = -1.15; // where the station is at the start: the Sun is ahead and above, and below it is the day side of the Earth
  let altM = 408000;
  let orbitW = (2 * Math.PI) / 5568; // rad per second (real)
  const SPEED = 24; // the orbit runs 24 times faster than the real one: one orbit in 3.9 minutes
  const sun = new THREE.DirectionalLight(0xfff6ea, 5.2);
  sun.castShadow = true;
  const smallGpu = DEV || Math.min(window.innerWidth, window.innerHeight) < 700; // a phone gets a smaller shadow map
  sun.shadow.mapSize.set(smallGpu ? 2048 : 4096, smallGpu ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 900 });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0x0a1228, 0x5d86d6, 0.8); // the light that the Earth throws up
  scene.add(hemi);
  const setSun = (p) => {
    sunAt(p);
    sun.position.copy(sunDir).multiplyScalar(500);
    sunUniform.value.copy(sunDir);
  };

  // ---- space: stars and the Milky Way
  const loader = new THREE.TextureLoader();
  const starPos = new Float32Array(4000 * 3);
  const starCol = new Float32Array(4000 * 3);
  for (let i = 0; i < 4000; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(2e7);
    starPos.set([v.x, v.y, v.z], i * 3);
    const b = 0.3 + Math.pow(Math.random(), 2) * 0.9;
    starCol.set([b, b * (0.9 + Math.random() * 0.1), b * (0.85 + Math.random() * 0.15)], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 1.8, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false })));
  const milky = new THREE.Mesh(new THREE.SphereGeometry(2.4e7, 32, 16), new THREE.MeshBasicMaterial({ color: 0x4a4a4a, side: THREE.BackSide, depthWrite: false, fog: false }));
  scene.add(milky);
  loader.load("textures/milkyway.jpg", (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    milky.material.map = t;
    milky.material.needsUpdate = true;
  });
  const sunDisc = sunBall(60000);
  scene.add(sunDisc);

  // ---- the Earth below
  // the 8k maps of NASA (Blue Marble: Next Generation, Black Marble 2016) where the graphics card and the screen can carry them, else the 4k ones
  const hiRes = renderer.capabilities.maxTextureSize >= 8192 && Math.min(window.innerWidth, window.innerHeight) >= 700;
  const earth = makeEarth(loader, sunUniform, hiRes);
  scene.add(earth.root);
  const placeEarth = () => {
    earth.root.position.set(0, -(R_EARTH + altM), 0);
  };
  const incl = (51.6 * Math.PI) / 180;
  const axisE = new THREE.Vector3(-Math.sin(incl), 0, Math.cos(incl)).normalize(); // the axis of the Earth against the plane of the orbit
  const qAlign = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axisE);
  const qTmp = new THREE.Quaternion();
  let spin = 1.6; // the first night pass (about four minutes in) goes over south east Asia, where the lights are
  const orbitPhase = () => psi;
  const updateEarth = () => {
    // the Earth as seen from the station: it turns once an orbit round the normal of the plane, and once a day round its own axis
    earth.root.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), orbitPhase());
    qTmp.setFromAxisAngle(new THREE.Vector3(0, 1, 0), spin);
    earth.surfaceHolder.quaternion.copy(qAlign).multiply(qTmp);
  };

  // ---- materials of the station
  const env = spaceEnv(renderer, sunAt(-1.15).clone());
  const e = (o) => new THREE.MeshStandardMaterial({ envMap: env, ...o });
  const rep = (t, x, y) => {
    const c = t.clone();
    c.repeat.set(x, y);
    c.needsUpdate = true;
    return c;
  };
  const pm = panelMaps();
  const repT = (t, x, y) => {
    const c = t.clone();
    c.repeat.set(x, y);
    c.needsUpdate = true;
    return c;
  };
  const goldT = foilTexture(224, 168, 64, 11);
  const M = {
    module: e({ map: repT(pm.map, 3, 2), bumpMap: repT(pm.bump, 3, 2), bumpScale: 2.2, roughnessMap: repT(pm.rough, 3, 2), color: 0xffffff, metalness: 0.55, roughness: 1, envMapIntensity: 1.4 }),
    gold: e({ map: rep(goldT, 3, 1), bumpMap: rep(goldT, 3, 1), bumpScale: 1.6, metalness: 0.95, roughness: 0.28, envMapIntensity: 1.5 }),
    white: e({ color: 0xeeeeea, metalness: 0.2, roughness: 0.5 }),
    truss: e({ color: 0xc4c7cc, metalness: 0.9, roughness: 0.32, envMapIntensity: 1.3 }),
    dark: e({ color: 0x26282d, metalness: 0.7, roughness: 0.5 }),
    steel: e({ color: 0x9a9da3, metalness: 0.9, roughness: 0.35 }),
    solar: e({ map: null, metalness: 0.75, roughness: 0.16, emissive: 0x030a1c, envMapIntensity: 1.6 }),
    // the back of a wing, as on the ISS: amber foil on which the rows of cells show through
    solarBack: e({ color: 0xffffff, metalness: 0.35, roughness: 0.45, emissive: 0x4a3418 }),
    radiator: e({ map: radiatorTexture(), metalness: 0.2, roughness: 0.45 }),
    window: new THREE.MeshStandardMaterial({ color: 0x1a2a40, emissive: 0xffe2b0, emissiveIntensity: 0.1, roughness: 0.1, metalness: 0.3 }),
    glass: e({ color: 0x223048, metalness: 0.2, roughness: 0.05 }),
    blue: e({ color: 0x2a64c9, metalness: 0.3, roughness: 0.5 }),
    visor: e({ color: 0xd4a64a, metalness: 1, roughness: 0.08 }),
    black: e({ color: 0x0f1013, metalness: 0.2, roughness: 0.8 }),
  };
  const solT = solarTexture();
  solT.repeat.set(4, 12);
  solT.anisotropy = renderer.capabilities.getMaxAnisotropy();
  solT.wrapS = solT.wrapT = THREE.RepeatWrapping;
  M.solar.map = solT;
  const backT = plainTexture((g, S) => {
    g.fillStyle = "#a8702c";
    g.fillRect(0, 0, S, S);
    g.strokeStyle = "#e8b866";
    for (let i = 0; i <= S; i += S / 16) {
      g.lineWidth = i % (S / 4) === 0 ? 4 : 1;
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.moveTo(0, i); g.lineTo(S, i); g.stroke();
    }
  }, 256, 1);
  backT.repeat.set(4, 12);
  backT.wrapS = backT.wrapT = THREE.RepeatWrapping;
  M.solarBack.map = M.solarBack.emissiveMap = backT;
  M.solarBack.needsUpdate = true;
  M.solar.needsUpdate = true;
  const sticker = (text, ground, ink, w, h, x, y, z, parent, ry = 0) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: labelTexture(text, ground, ink), roughness: 0.7, side: THREE.DoubleSide }));
    p.position.set(x, y, z);
    p.rotation.y = ry;
    parent.add(p);
    return p;
  };

  // ---- the parts of the station (metres); modules along x, the truss along z, the Earth below (−y)
  const st = new THREE.Group();
  scene.add(st);
  const TRUSS_Y = 5.4;
  const wingZ = (k) => 14 + 13.5 * k;
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 6);
  function makeTruss(pairs) {
    const g = new THREE.Group();
    const half = wingZ(pairs - 1) + 3;
    const w = 2.1;
    const bays = Math.ceil((half * 2) / 5);
    const len = bays * 5;
    const parts = [];
    const addBeam = (a, b, r) => parts.push([a, b, r]);
    for (const sx of [-w, w]) for (const sy of [-w, w]) addBeam(new THREE.Vector3(sx, sy, -len / 2), new THREE.Vector3(sx, sy, len / 2), 0.17);
    for (let i = 0; i <= bays; i++) {
      const z = -len / 2 + i * 5;
      const c = [[-w, -w], [w, -w], [w, w], [-w, w]];
      for (let k = 0; k < 4; k++) addBeam(new THREE.Vector3(c[k][0], c[k][1], z), new THREE.Vector3(c[(k + 1) % 4][0], c[(k + 1) % 4][1], z), 0.1);
      if (i < bays) {
        for (let k = 0; k < 4; k++) {
          const a = c[k];
          const b = c[(k + 1) % 4];
          addBeam(new THREE.Vector3(a[0], a[1], z), new THREE.Vector3(b[0], b[1], z + 5), 0.07);
        }
      }
    }
    const inst = new THREE.InstancedMesh(unitCyl, M.truss, parts.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    parts.forEach(([a, b, r], i) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const l = d.length();
      q.setFromUnitVectors(up, d.normalize());
      m.compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(r, l, r));
      inst.setMatrixAt(i, m);
    });
    inst.castShadow = inst.receiveShadow = true;
    g.add(inst);
    g.position.y = TRUSS_Y;
    return g;
  }
  function makeNode() {
    const g = new THREE.Group();
    xcyl(2.2, 5.5, M.module, 0, 0, 0, g, 40);
    for (const s of [-1, 1]) {
      xcyl(0.95, 0.5, M.dark, s * 2.8, 0, 0, g, 24);
      const band = xcyl(2.22, 0.7, M.gold, s * 1.9, 0, 0, g, 40);
      band.scale.set(1, 1, 1);
    }
    // radial ports (+z, −z, up) and the cupola below
    for (const dz of [1, -1]) cyl(1.1, 1.0, M.white, 0, 0, dz * 2.7, g, 24).rotation.x = Math.PI / 2;
    cyl(0.5, 3.0, M.truss, 0, 3.6, 0, g, 12); // strut up to the truss
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.glass);
    dome.rotation.x = Math.PI;
    dome.position.y = -2.2;
    dome.castShadow = true;
    g.add(dome);
    cyl(1.6, 0.5, M.white, 0, -2.2, 0, g, 28);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      bx(0.12, 1.3, 0.12, M.steel, Math.cos(a) * 1.45, -2.9, Math.sin(a) * 1.45, g).rotation.set(0, 0, 0);
    }
    sticker("NODE", "#f2f2f2", "#1b2a55", 1.6, 0.6, 0, 0.9, 2.21, g);
    return g;
  }
  function makeBatteries(kwh) {
    const g = new THREE.Group();
    const n = Math.max(2, Math.min(16, Math.ceil(kwh / 20)));
    for (let i = 0; i < n; i++) {
      const b = bx(1.2, 1.0, 0.9, M.white, 0, 0, 0, g);
      b.position.set(((i % 2) - 0.5) * 3.2, TRUSS_Y + 2.1 + 0.6, (Math.floor(i / 2) - n / 4 + 0.5) * 1.6);
      bx(1.0, 0.05, 0.7, M.dark, b.position.x, b.position.y + 0.53, b.position.z, g);
    }
    return g;
  }
  function makeWing(side, k) {
    const g = new THREE.Group();
    g.position.set(0, TRUSS_Y, side * wingZ(k));
    const inner = new THREE.Group(); // turned by the alpha and beta joints (set every frame)
    g.add(inner);
    cyl(0.4, 4.4, M.steel, 0, 0, 0, inner, 12);
    cyl(0.6, 0.6, M.dark, 0, 0, 0, inner, 16);
    const blankets = [];
    for (const s of [-1, 1]) {
      const b = new THREE.Group();
      b.position.y = s * 2.0;
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.06, 35, 12), [M.solar, M.solarBack, M.dark, M.dark, M.dark, M.dark]);
      sheet.position.y = s * 17.5;
      sheet.castShadow = sheet.receiveShadow = true;
      b.add(sheet);
      for (const zz of [-6, 6]) bx(0.14, 35.2, 0.18, M.dark, 0, s * 17.5, zz, b);
      for (const yy of [0.1, 35]) bx(0.14, 0.18, 12.2, M.dark, 0, s * yy, 0, b);
      inner.add(b);
      blankets.push(b);
    }
    g.userData.inner = inner;
    g.userData.blankets = blankets;
    g.userData.deploy = (t) => blankets.forEach((b) => b.scale.set(1, Math.max(0.02, t), 1));
    return g;
  }
  function makeModule(type, idx) {
    const g = new THREE.Group();
    const L = 9;
    const R = 2.1;
    xcyl(R, L, M.module, 0, 0, 0, g, 40);
    for (const s of [-1, 1]) {
      xcyl(R * 0.9, 0.5, M.white, s * (L / 2 + 0.2), 0, 0, g, 32);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.5, 0.12, 10, 32), M.dark);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = s * (L / 2 + 0.47);
      g.add(ring);
    }
    xcyl(R + 0.03, 0.55, type === "lab" ? M.blue : M.gold, -2.2, 0, 0, g, 40);
    xcyl(R + 0.03, 0.55, type === "lab" ? M.blue : M.gold, 2.2, 0, 0, g, 40);
    for (let w = 0; w < 3; w++) for (const s of [-1, 1]) bx(0.8, 0.5, 0.1, M.window, -1.7 + w * 1.7, 0.2, s * (R - 0.01), g);
    for (const s of [-1, 1]) for (let r = 0; r < 4; r++) {
      const rail = cyl(0.05, 6, M.steel, 0, 0, 0, g, 6);
      const a = Math.PI / 2 + s * (0.5 + r * 0.22);
      rail.position.set(0, Math.sin(a) * (R + 0.15), Math.cos(a) * (R + 0.15));
      rail.rotation.z = Math.PI / 2;
    }
    if (type === "lab") {
      for (const zs of [-1, 1]) {
        bx(3.0, 1.1, 1.2, M.dark, -1.5, 0.5, zs * (R + 0.6), g);
        bx(1.6, 0.9, 1.0, M.white, 2.2, 0.3, zs * (R + 0.55), g);
      }
      const dish = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 8, 0, Math.PI * 2, 0, Math.PI / 3), M.white);
      dish.position.set(1.5, R + 0.9, 0);
      dish.rotation.x = -0.4;
      g.add(dish);
    } else {
      bx(2.4, 0.5, 1.2, M.dark, 0, R + 0.4, 0, g);
    }
    sticker(type === "lab" ? `LAB ${idx}` : `LIVING ${idx}`, "#f2f2f2", "#1b2a55", 1.7, 0.6, 0.3, 0.2, R + 0.02, g);
    return g;
  }
  function makeRadiator() {
    const g = new THREE.Group();
    const panelG = new THREE.Group();
    panelG.position.y = 0;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, 11.8, 3.4), M.radiator);
    p.position.y = 5.9;
    p.castShadow = p.receiveShadow = true;
    panelG.add(p);
    cyl(0.12, 12, M.steel, 0, 6, 1.8, panelG, 8);
    cyl(0.12, 12, M.steel, 0, 6, -1.8, panelG, 8);
    g.add(panelG);
    g.userData.deploy = (t) => panelG.scale.set(1, Math.max(0.02, t), 1);
    return g;
  }
  function makePort(kind) {
    const g = new THREE.Group();
    cyl(0.95, 1.4, M.white, 0, 0.7, 0, g, 24);
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.1, 8, 28), M.dark);
    r.rotation.x = Math.PI / 2;
    r.position.y = 1.4;
    g.add(r);
    if (kind === "crew") {
      cyl(0.95, 2.2, M.white, 0, 2.6, 0, g, 28);
      cyl(0.3, 1.3, M.black, 0, 4.35, 0, g, 28, 0.95); // the nose cone
      cyl(1.0, 0.9, M.white, 0, 1.8, 0, g, 28);
      bx(0.2, 0.9, 0.5, M.gold, 1.05, 2.9, 0, g);
      sticker("CREW", "#f2f2f2", "#b3261e", 1.1, 0.45, 0, 2.9, 0.97, g);
    } else if (kind === "cargo") {
      cyl(1.15, 3.4, M.white, 0, 3.1, 0, g, 28);
      cyl(1.15, 1.2, M.gold, 0, 5.4, 0, g, 28);
      for (const s of [-1, 1]) {
        const w = bx(0.05, 4.5, 1.7, M.solar, s * 2.3, 3.2, 0, g);
        w.rotation.z = 0;
      }
      sticker("CARGO", "#f2f2f2", "#1b2a55", 1.4, 0.5, 0, 3.0, 1.17, g);
    }
    return g;
  }
  function makeArm() {
    const g = new THREE.Group();
    // the foot rests on the two upper beams of the truss (they lie 4.2 m apart, 0.17 m thick) and stands in the middle of it
    g.position.set(0, TRUSS_Y + 2.1, 0);
    bx(4.7, 0.2, 1.4, M.dark, 0, 0.27, 0, g);
    bx(1.0, 0.6, 1.0, M.dark, 0, 0.67, 0, g);
    const shoulder = new THREE.Group();
    shoulder.position.y = 1.07;
    g.add(shoulder);
    ball(0.45, M.dark, 0, 0, 0, shoulder, 16);
    const b1 = new THREE.Group();
    shoulder.add(b1);
    cyl(0.2, 7, M.white, 0, 3.5, 0, b1, 14);
    const elbow = new THREE.Group();
    elbow.position.y = 7;
    b1.add(elbow);
    ball(0.4, M.dark, 0, 0, 0, elbow, 16);
    const b2 = new THREE.Group();
    elbow.add(b2);
    cyl(0.2, 7, M.white, 0, 3.5, 0, b2, 14);
    const wrist = new THREE.Group();
    wrist.position.y = 7;
    b2.add(wrist);
    ball(0.3, M.dark, 0, 0, 0, wrist, 12);
    cyl(0.14, 1.4, M.steel, 0, 0.9, 0, wrist, 10);
    bx(0.3, 0.5, 0.3, M.dark, 0, 1.8, 0, wrist);
    g.userData.joints = { shoulder, b1, elbow, b2, wrist };
    g.userData.tip = wrist;
    return g;
  }
  function makeAstronaut() {
    const g = new THREE.Group();
    bx(0.62, 0.78, 0.4, M.white, 0, 1.25, 0, g);
    bx(0.5, 0.74, 0.32, M.white, 0, 1.3, -0.34, g);
    for (const s of [-1, 1]) {
      cyl(0.15, 0.8, M.white, s * 0.17, 0.5, 0, g, 12);
      bx(0.26, 0.16, 0.4, M.dark, s * 0.17, 0.08, 0.06, g);
      const arm = cyl(0.1, 0.7, M.white, s * 0.42, 1.2, 0.05, g, 10);
      arm.rotation.z = s * 0.15;
    }
    ball(0.28, M.white, 0, 1.9, 0, g, 18);
    ball(0.25, M.visor, 0, 1.9, 0.07, g, 18).scale.set(1, 0.9, 0.85);
    return g;
  }

  // ---- the parts as a list, each belongs to a step of the guide
  let parts = [];
  let wings = [];
  let armPart = null;
  function disposeGroup(o) {
    o.traverse((c) => c.geometry?.dispose?.());
    o.removeFromParent();
  }
  const FAR = new THREE.Vector3(70, 55, 120);
  function buildParts(design) {
    for (const p of parts) disposeGroup(p.g);
    parts = [];
    wings = [];
    armPart = null;
    const add = (g, step, kind, extra = {}) => {
      st.add(g);
      parts.push({ g, step, kind, fin: g.position.clone(), state: "hidden", ...extra });
      return g;
    };
    add(makeTruss(design.pairs), 0, "fly");
    add(makeNode(), 0, "fly");
    // power
    for (let k = 0; k < design.pairs; k++)
      for (const side of [-1, 1]) {
        const w = makeWing(side, k);
        wings.push(w);
        add(w, 1, "deploy");
      }
    add(makeBatteries(design.batteryKwh), 1, "fly");
    // modules: along x, alternating the two sides
    const order = [];
    let h = design.hab;
    let l = design.lab;
    while (h > 0 || l > 0) {
      if (h > 0) {
        order.push("hab");
        h--;
      }
      if (l > 0) {
        order.push("lab");
        l--;
      }
    }
    const ends = { 1: 2.75, "-1": 2.75 };
    let nh = 0;
    let nl = 0;
    order.forEach((type, i) => {
      const side = i % 2 === 0 ? 1 : -1;
      const idx = type === "lab" ? ++nl : ++nh;
      const m = makeModule(type, idx);
      m.position.x = side * (ends[side] + 4.5 + 0.3);
      ends[side] += 9.4;
      add(m, 2, "fly");
    });
    // Radiators on the truss, on both sides of the middle, side by side across it. They stay within 7.2 m of the middle: the solar wings turn
    // round the truss and sweep everything from 8 m outwards, so nothing may stand there.
    for (let i = 0; i < design.radiators; i++) {
      const r = makeRadiator();
      const side = i % 2 === 0 ? 1 : -1;
      r.position.set([-1.8, 1.8, -0.6, 0.6][Math.floor(i / 2)] ?? 0, TRUSS_Y + 2.1, side * 5.4);
      add(r, 3, "deploy");
    }
    // docking ports: the node's sides first, then the ends of the chain
    const slots = [
      { pos: new THREE.Vector3(0, 0, 3.2), rot: [Math.PI / 2, 0, 0] },
      { pos: new THREE.Vector3(0, 0, -3.2), rot: [-Math.PI / 2, 0, 0] },
      { pos: new THREE.Vector3(ends[1] + 0.9, 0, 0), rot: [0, 0, -Math.PI / 2] },
      { pos: new THREE.Vector3(-ends[-1] - 0.9, 0, 0), rot: [0, 0, Math.PI / 2] },
      { pos: new THREE.Vector3(ends[1] - 4.5, -2.4, 0), rot: [Math.PI, 0, 0] },
      { pos: new THREE.Vector3(-ends[-1] + 4.5, -2.4, 0), rot: [Math.PI, 0, 0] },
    ];
    for (let i = 0; i < design.ports; i++) {
      const p = makePort(i === 0 ? "crew" : i === 1 ? "cargo" : "none");
      p.position.copy(slots[i].pos);
      p.rotation.set(...slots[i].rot);
      add(p, 4, "fly");
    }
    if (design.arm) {
      armPart = makeArm();
      add(armPart, 4, "fly");
    }
    const crew = new THREE.Group();
    for (let i = 0; i < Math.min(design.crew, 4); i++) {
      const a = makeAstronaut();
      a.position.set(-10 + i * 6, TRUSS_Y + 7 + i * 1.4, 4 + i * 2);
      a.rotation.set(0.4 * i, 1 + i, 0.2 * i);
      a.userData.drift = i + 1;
      crew.add(a);
    }
    add(crew, 5, "pop");
    for (const p of parts) p.fin = p.g.position.clone();
    placeAll(step);
  }

  // ---- state of the guide and the animation of the parts
  let step = 0;
  let queue = [];
  let current = null;
  const setVisible = (p, on) => {
    p.g.visible = on;
  };
  function placeAll(upTo) {
    queue = [];
    current = null;
    for (const p of parts) {
      p.state = p.step <= upTo ? "placed" : "hidden";
      p.g.position.copy(p.fin);
      p.g.scale.set(1, 1, 1);
      p.g.userData.deploy?.(1);
      setVisible(p, p.state === "placed");
    }
  }
  function goStep(n) {
    n = Math.max(0, Math.min(steps.length - 1, n));
    if (n === step) return false;
    peek?.off();
    const forward = n > step;
    step = n;
    if (step === steps.length - 1) book?.unlock(1); // the tour is through: the missions open up
    lookAtStep(n);
    if (forward && !reducedMotion) {
      for (const p of parts) if (p.step <= step && p.state === "hidden") queue.push(p);
      queue.sort((a, b) => a.step - b.step);
    } else placeAll(step);
    drawGuide();
    return true;
  }
  function startPart(p) {
    current = { p, t: 0 };
    p.state = "anim";
    setVisible(p, true);
    p.g.position.copy(p.fin);
    current.dir = FAR.clone().multiplyScalar(0.6 + Math.random() * 0.5);
    current.dur = p.kind === "fly" ? (DEV ? 1 : 2.4) : p.kind === "deploy" ? 2.6 : 0.8;
    if (p.kind === "deploy") p.g.userData.deploy?.(0);
    if (p.kind === "pop") p.g.scale.setScalar(0.01);
  }
  function stepAnim(dt) {
    if (!current) {
      if (!queue.length) return;
      startPart(queue.shift());
    }
    const c = current;
    c.t += dt / c.dur;
    const t = Math.min(1, c.t);
    const p = c.p;
    if (p.kind === "fly") {
      const k = (1 - t) * (1 - t);
      p.g.position.copy(p.fin).addScaledVector(c.dir, k);
    } else if (p.kind === "deploy") p.g.userData.deploy?.(ease(t));
    else p.g.scale.setScalar(Math.max(0.01, ease(t)));
    if (t >= 1) {
      p.state = "placed";
      p.g.position.copy(p.fin);
      p.g.scale.set(1, 1, 1);
      p.g.userData.deploy?.(1);
      current = null;
    }
  }

  // ---- the camera: from far out in space down to the station
  const HOME = new THREE.Vector3(64, 52, 112); // a low look towards the horizon: the edge of the Earth with its thin air, and the ground foreshortened instead of magnified
  const AIM = new THREE.Vector3(0, 0, 0);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 14;
  controls.maxDistance = 600;
  controls.target.copy(AIM);
  controls.enabled = false;
  const START = new THREE.Vector3(3.2e6, 1.6e6, 7.4e6);
  camera.position.copy(START);
  const intro = { t: reducedMotion ? 99 : 0, dur: 6, began: !opts.go, done: false };
  const introStart = START.clone();
  // the distance falls with the logarithm, the direction turns from the view of the whole Earth to the view of the station
  let introAt = (u) => {
    const k = ease(u);
    const d0 = START.length();
    const d1 = HOME.length();
    const dist = Math.exp(Math.log(d0) + (Math.log(d1) - Math.log(d0)) * k);
    const dir = tmpV.copy(START).normalize().lerp(HOME.clone().normalize(), k).normalize();
    camera.position.copy(dir).multiplyScalar(dist);
  };
  const finishIntro = () => {
    intro.done = true;
    speakStep(); // the guide reads by itself on arrival (only while the voice switch of the page is on)
    camera.position.copy(HOME);
    controls.target.copy(AIM);
    controls.enabled = true;
    fade.style.opacity = "0";
    skip.hidden = true;
  };
  skip.addEventListener("click", finishIntro);

  // ---- the panel
  const guide = document.createElement("div");
  guide.className = "island-guide area-guide";
  const gHead = document.createElement("div");
  gHead.className = "island-guide-head";
  const gTitle = document.createElement("h3");
  const gText = document.createElement("p");
  const gRow = document.createElement("div");
  gRow.className = "island-guide-row";
  const prev = document.createElement("button");
  prev.type = "button";
  prev.className = "uni-link";
  prev.textContent = tx.prev;
  const next = document.createElement("button");
  next.type = "button";
  next.className = "uni-primary";
  const dots = document.createElement("span");
  dots.className = "island-guide-dots";
  const speakStep = () => readAloud(lang, [steps[step].join(". ").replace(/([?!.])\. /g, "$1 ")], null);
  const stepBy = (n) => {
    if (goStep(n)) speakStep();
  };
  prev.addEventListener("click", () => stepBy(step - 1));
  next.addEventListener("click", () => stepBy(step + 1));
  gRow.append(prev, dots, next);
  gHead.append(gTitle, readToggle(lang, () => [steps[step].join(". ").replace(/([?!.])\. /g, "$1 ")])); // start and stop the reading
  guide.append(gHead, gText, gRow);
  function drawGuide() {
    const [name, text] = steps[step];
    gTitle.textContent = `${tx.step} ${step + 1}/${steps.length}: ${name}`;
    gText.textContent = text;
    prev.disabled = step === 0;
    next.disabled = step === steps.length - 1;
    next.textContent = step === steps.length - 1 ? tx.last : tx.next;
    dots.replaceChildren(
      ...steps.map((_, i) => {
        const d = document.createElement("button");
        d.type = "button";
        d.className = `island-guide-dot${i === step ? " on" : i < step ? " done" : ""}`;
        d.setAttribute("aria-label", `${tx.step} ${i + 1}`);
        d.addEventListener("click", () => stepBy(i));
        return d;
      })
    );
  }
  let test = null;
  let design = null;
  let analysis = null;
  let book = null; // the chapters of the panel
  let peek = null; // the two "show me" buttons
  let fast = false; // day and night in fast motion
  let far = null; // the way out to see the orbit to scale
  const hooks = {
    change(d, r) {
      peek?.off();
      design = d;
      analysis = r;
      altM = d.altKm * 1000;
      orbitW = (2 * Math.PI) / r.period;
      placeEarth();
      if (test) endTest(true);
      buildParts(d);
    },
    check() {},
    showBuild() {
      book?.show(2);
    },
    showTest() {
      book?.show(3);
    },
    run(done) {
      startTest(done);
    },
    skip() {
      endTest(true, true);
    },
  };
  const widget = stationWidget(lang, store, hooks);
  panel.append(guide, widget.root);
  const titleCard = widget.root.querySelector(":scope > .rk-head");
  if (titleCard) panel.prepend(titleCard); // the name of the workshop stands at the top, as with the rocket
  // two things to look at in the chapter "Verstehen": day and night in fast motion, and the orbit to scale
  const pk = peekText(lang, "station");
  const ring = new THREE.Group(); // the orbit and the place of the station on it
  {
    const pts = [];
    for (let i = 0; i < 256; i++) pts.push(new THREE.Vector3(Math.cos((i / 256) * 2 * Math.PI), Math.sin((i / 256) * 2 * Math.PI), 0));
    ring.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x8fe6ff, fog: false, toneMapped: false, depthTest: true })));
    const dot = new THREE.Points(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1, 0)]), new THREE.PointsMaterial({ color: 0xffd27a, size: 11, sizeAttenuation: false, toneMapped: false }));
    ring.add(dot);
    ring.visible = false;
    scene.add(ring);
  }
  const num = (v) => Math.round(v).toLocaleString(lang);
  const inShadowNow = () => Math.abs(wrapPi(psi - Math.PI)) < halfShadow();
  peek = peeks([
    {
      icon: "🌓",
      label: pk.day,
      note: () => pk.dayNote(num(analysis.period / 60), num(86400 / analysis.period), num(analysis.eclipseS / 60), inShadowNow()),
      start() {
        if (!intro.done || test) return false;
        fast = true;
      },
      stop: () => (fast = false),
    },
    {
      icon: "🌍",
      label: pk.high,
      note: () => pk.highNote(num(design.altKm), ((design.altKm * 1000 * 100) / R_EARTH).toLocaleString(lang, { maximumFractionDigits: 1 })),
      start() {
        if (!intro.done || test) return false;
        const centre = new THREE.Vector3(0, -(R_EARTH + altM), 0);
        // from far away with a long lens: from near by the Earth itself would hide the orbit, which is only 6 % wider
        camera.fov = 14;
        const half = Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect);
        const dist = ((R_EARTH + altM) / half) * 1.15;
        ring.position.copy(centre);
        ring.scale.setScalar(R_EARTH + altM);
        ring.visible = true;
        glide = null;
        controls.enabled = false;
        far = { t: reducedMotion ? 1 : 0, from: camera.position.clone(), aim0: controls.target.clone(), pos: centre.clone().add(new THREE.Vector3(0, 0, dist)), aim: centre };
        camera.near = 100000;
        camera.far = 3e8;
        camera.updateProjectionMatrix();
      },
      stop() {
        ring.visible = false;
        far = null;
        camera.fov = 48;
        camera.near = 4;
        camera.far = 4e7;
        camera.updateProjectionMatrix();
        camera.position.copy(HOME);
        controls.target.copy(AIM);
        controls.enabled = true;
      },
    },
  ]);
  // the panel in four chapters: understand, mission, build, test
  {
    const [understand, mission, build, check] = widget.parts;
    book = chapters(lang, panel, [[guide, ...peek.nodes, ...understand], [...mission], [...build], [...check]], "station", startLevel(store));
    panel.prepend(book.bar); // the tabs at the very top: every pixel below counts
    guide.after(...peek.nodes);
  }

  // ---- the test: four orbits with the shadow of the Earth
  const ORBITS = 4;
  const SIM_ORBIT_S = 10; // seconds for an orbit while the test runs
  // what the film showed: how many orbits the station came through, and how low the battery fell
  const filmOf = (T) => ({ orbits: Math.min(ORBITS, T.dark ? Math.floor(T.done / (2 * Math.PI)) + 1 : ORBITS), minPct: Math.max(0, T.minPct), dark: !!T.dark });
  function endTest(silent, judge = false) {
    const done = test?.report;
    test = null;
    M.window.emissiveIntensity = 0.1;
    if (silent) message.hidden = true;
    drawGuide();
    done?.(judge);
  }
  function startTest(done) {
    if (!design || test) return done(true);
    peek?.off();
    goStep(steps.length - 1); // the whole station flies for its test
    const cap = 0.8 * design.batteryKwh;
    test = { psi0: psi, done: 0, soc: cap, cap, minPct: 100, a: analysis, d: design, over: false, since: 0, report: done };
    message.hidden = false;
    message.textContent = "";
  }
  const halfShadow = () => Math.asin(R_EARTH / (R_EARTH + altM));
  const wrapPi = (x) => ((((x + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  function stepTest(dt) {
    const T = test;
    if (T.over) {
      if (T.report) {
        T.report(true, filmOf(T)); // the film is over: now the mission is judged
        T.report = null;
      }
      T.since += dt;
      if (T.since > 9) {
        endTest(false);
        message.hidden = true;
      }
      return;
    }
    const dPsi = (dt * 2 * Math.PI) / SIM_ORBIT_S;
    T.done += dPsi;
    psi += dPsi;
    const inShadow = Math.abs(wrapPi(psi - Math.PI)) < halfShadow();
    const hours = (dt * (T.a.period / SIM_ORBIT_S)) / 3600;
    const gen = inShadow ? 0 : T.a.genKw;
    const net = gen - T.a.loadKw;
    if (net >= 0) T.soc = Math.min(T.cap, T.soc + net * hours * 0.85);
    else T.soc = Math.max(0, T.soc + net * hours);
    const pct = T.cap > 0 ? Math.round((T.soc / T.cap) * 100) : 0;
    T.minPct = Math.min(T.minPct, pct);
    const orbit = Math.min(ORBITS, Math.floor(T.done / (2 * Math.PI)) + 1);
    M.window.emissiveIntensity = inShadow ? 1.3 : 0.1;
    message.textContent = tx.testOrbit(orbit, ORBITS, gen.toFixed(0), pct, inShadow ? tx.shadow : tx.sun);
    if (T.soc <= 1e-6 && net < 0) {
      T.over = true;
      T.dark = true;
      message.textContent = tx.blackout(orbit);
      M.window.emissiveIntensity = 0;
    } else if (T.done >= ORBITS * 2 * Math.PI) {
      T.over = true;
      message.textContent = tx.survived(ORBITS, T.minPct);
    }
  }

  // ---- While the guide speaks of the modules, the radiators, the docking ports and the robot arm, the camera flies close to them
  // (steps 2 to 4); for the other steps it goes back to the view of the whole station.
  // The solar wings sweep everything from 8 m beside the middle of the truss, so the camera looks nearly across the truss: at the modules,
  // the ports and the arm from below, at the radiators from the side they face.
  const LOOK = { 2: new THREE.Vector3(0.45, -0.85, 0.12).normalize(), 3: new THREE.Vector3(0.9, 0.4, 0.1).normalize(), 4: new THREE.Vector3(0.5, -0.82, 0.12).normalize() };
  let glide = null;
  function lookAtStep(n) {
    if (!intro.done) return;
    let pos = HOME.clone();
    let aim = AIM.clone();
    const box = new THREE.Box3();
    if (n >= 2 && n <= 4) {
      st.updateMatrixWorld(true);
      for (const p of parts) if (p.step === n) box.expandByObject(p.g);
    }
    if (!box.isEmpty()) {
      const CLOSE_DIR = LOOK[n];
      aim = box.getCenter(new THREE.Vector3());
      const right = new THREE.Vector3().crossVectors(camera.up, CLOSE_DIR).normalize();
      const up = new THREE.Vector3().crossVectors(CLOSE_DIR, right);
      const tanV = Math.tan((camera.fov * Math.PI) / 360);
      const tanH = tanV * camera.aspect;
      let dist = controls.minDistance + 4;
      const v = new THREE.Vector3();
      for (let i = 0; i < 8; i++) {
        v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(aim);
        dist = Math.max(dist, v.dot(CLOSE_DIR) + 1.1 * Math.max(Math.abs(v.dot(right)) / tanH, Math.abs(v.dot(up)) / tanV));
      }
      pos = aim.clone().addScaledVector(CLOSE_DIR, dist);
    }
    glide = { t: reducedMotion ? 1 : 0, pos0: camera.position.clone(), aim0: controls.target.clone(), pos, aim };
  }
  controls.addEventListener("start", () => (glide = null)); // the visitor takes the camera
  // A press on a part of the station: the camera goes to it, and a drag turns round it. A press on empty space goes back.
  let round = false;
  onPress({
    dom: renderer.domElement,
    camera,
    controls,
    objects: () => parts.map((p) => p.g),
    whole: (o) => o.parent === st,
    picked(o) {
      if (!o) {
        if (round) glide = { t: 0, pos0: camera.position.clone(), aim0: controls.target.clone(), pos: HOME.clone(), aim: AIM.clone() };
        round = false;
        return;
      }
      round = true;
      const bounds = new THREE.Box3().setFromObject(o);
      const aim = bounds.getCenter(new THREE.Vector3());
      const dist = Math.min(150, Math.max(controls.minDistance + 4, bounds.getSize(new THREE.Vector3()).length() * 1.2));
      const pos = aim.clone().addScaledVector(camera.position.clone().sub(aim).normalize(), dist); // from the same side as now
      glide = { t: 0, pos0: camera.position.clone(), aim0: controls.target.clone(), pos, aim };
    },
  });

  // ---- the frame
  drawGuide();
  const clock = new THREE.Clock();
  let running = true;
  const basisM = new THREE.Matrix4();
  const nV = new THREE.Vector3();
  const uV = new THREE.Vector3();
  const wV = new THREE.Vector3();
  const trackSun = () => {
    // alpha joint: the long axis of the wings stands across the direction of the Sun in the plane x-y; beta: each wing turns its face to the Sun
    const S = sunDir;
    const alpha = Math.atan2(S.y, S.x);
    uV.set(-Math.sin(alpha), Math.cos(alpha), 0);
    const n1 = nV.set(Math.cos(alpha), Math.sin(alpha), 0).clone();
    const beta = Math.atan2(S.z, S.dot(n1));
    const nn = n1.clone().multiplyScalar(Math.cos(beta)).add(new THREE.Vector3(0, 0, Math.sin(beta)));
    wV.crossVectors(nn, uV);
    basisM.makeBasis(nn, uV, wV);
    for (const w of wings) w.userData.inner.quaternion.setFromRotationMatrix(basisM);
  };
  const tmpV = new THREE.Vector3();
  const frame = () => {
    if (!running) return;
    if (!intro.began) return void requestAnimationFrame(frame); // from the map: the station waits hidden
    const dt = Math.min(DEV ? 1 : 0.05, clock.getDelta());
    if (!intro.done) {
      intro.t += dt;
      introAt(Math.min(1, intro.t / intro.dur));
      controls.target.copy(AIM);
      camera.lookAt(AIM);
      fade.style.opacity = String(Math.max(0, 1 - intro.t * 1.8));
      if (intro.t >= intro.dur) finishIntro();
    } else if (glide) {
      glide.t = Math.min(1, glide.t + dt / 1.6);
      const k = ease(glide.t);
      camera.position.lerpVectors(glide.pos0, glide.pos, k);
      controls.target.lerpVectors(glide.aim0, glide.aim, k);
      if (glide.t >= 1) glide = null;
    }
    if (!test) psi += dt * (fast ? (2 * Math.PI) / 14 : orbitW * SPEED);
    if (fast) peek.tell();
    spin += dt * ((2 * Math.PI) / 86164) * SPEED;
    stepAnim(dt);
    if (test) stepTest(dt);
    setSun(psi);
    sunDisc.position.copy(sunDir).multiplyScalar(1.6e7);
    sunDisc.lookAt(0, 0, 0);
    hemi.intensity = 0.25 + 0.9 * Math.max(0, Math.cos(psi));
    updateEarth();
    earth.uSunView.value.copy(sunDir).transformDirection(camera.matrixWorldInverse);
    trackSun();
    if (armPart) {
      const j = armPart.userData.joints;
      const tt = performance.now() / 1000;
      j.shoulder.rotation.set(0, Math.sin(tt * 0.18) * 0.7, 0.35 + Math.sin(tt * 0.13) * 0.12);
      j.elbow.rotation.z = -0.9 + Math.sin(tt * 0.21) * 0.35;
      j.wrist.rotation.z = 0.5;
    }
    for (const p of parts)
      if (p.step === 5 && p.state !== "hidden")
        for (const a of p.g.children) {
          const k = a.userData.drift;
          const tt = performance.now() / 1000;
          a.rotation.x += Math.sin(tt * 0.4 + k) * 0.001;
          a.rotation.y += 0.0008 * k;
        }
    if (far) {
      far.t = Math.min(1, far.t + dt / 2.6);
      const k = ease(far.t);
      const d0 = Math.max(1, far.from.distanceTo(far.aim));
      const d1 = far.pos.distanceTo(far.aim);
      const dir = far.from.clone().sub(far.aim).normalize().lerp(far.pos.clone().sub(far.aim).normalize(), k).normalize();
      camera.position.copy(far.aim).addScaledVector(dir, Math.exp(Math.log(d0) + (Math.log(d1) - Math.log(d0)) * k));
      camera.lookAt(far.aim0.clone().lerp(far.aim, Math.min(1, k * 2)));
    } else controls.update();
    composer.render(dt);
    requestAnimationFrame(frame);
  };
  if (DEV) window.__st = { camera, controls, scene, get step() { return step; }, goStep, get queue() { return queue; }, get parts() { return parts; }, startTest: () => startTest(() => {}), finishIntro, setPsi: (v) => (psi = v), setSpin: (v) => (spin = v) };
  resize();
  placeEarth();
  if (reducedMotion) finishIntro();
  requestAnimationFrame(frame);
  // from the map the world is made ready first, and the flight of the map hands over to the camera with its own speed
  mapGate(opts, {
    compile: () => renderer.compileAsync?.(scene, camera),
    warm: () => composer.render(0),
    begin: (rate) => {
      if (rate && !intro.done) {
        const path = diveIntro(introStart, HOME, AIM, rate);
        intro.dur = path.dur;
        introAt = (u) => camera.position.copy(path.at(u));
      }
      intro.began = true;
      root.style.opacity = "1";
    },
  });

  const shut = () => {
    document.removeEventListener("keydown", onKey); // (also when the scene was closed with the button: the listener holds the whole scene)
    stopReading();
    running = false;
    ro.disconnect();
    controls.dispose();
    composer.dispose();
    stopMem();
    renderer.dispose();
    renderer.forceContextLoss(); // gives the drawing context back at once (a phone allows only a few)
    renderer.domElement.width = renderer.domElement.height = 1; // (the drawing buffer of the picture goes at once: a phone keeps it until it cleans up)
    scene.traverse((o) => {
      o.geometry?.dispose?.();
      const m = o.material;
      for (const mm of Array.isArray(m) ? m : m ? [m] : []) {
        for (const k of ["map", "bumpMap", "alphaMap", "envMap", "emissiveMap"]) mm[k]?.dispose?.();
        mm.dispose?.();
      }
    });
    root.remove();
    onClose?.();
  };
  close.addEventListener("click", shut);
  bar.insertBefore(missionButton(lang, shut), close); // back to Mission Control, as in the other workshops
  const onKey = (ev) => {
    if (ev.key === "Escape") {
      document.removeEventListener("keydown", onKey);
      shut();
    }
  };
  document.addEventListener("keydown", onKey);
  return { close: shut };
}
void WING;
