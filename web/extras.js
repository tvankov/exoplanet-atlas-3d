// "More to see" for some discoveries: a small button at the edge of the picture that opens a card with one extra thing to try.
// Sources of the numbers (read 7 December 2026):
//   Great Red Spot width: NASA/JPL, "Jupiter's Great Red Spot is smaller than ever measured" (late 1800s 41,000 km, 1979 23,300 km, 2014 16,500 km)
//   Halley: perihelion 28 July 2061 (calculations of JPL as reported; the exact day can still shift)
//   S2: NASA/ESO/MPG: 16 years, closest in May 2018 at under 20 billion km; eccentricity about 0.88
//   Crab pulsar: about 30 turns a second (NASA)
//   Proxima flare of 1 May 2019: 7 seconds, about 14,000 times brighter in ultraviolet (NRAO; MacGregor et al. 2021)
//   The Sun: red giant in about 5 billion years, more than 100 times as wide, then a white dwarf as small as the Earth (NASA)
//   Planets: dust grains, pebbles, planetesimals, planets; millions of years (NASA)
//   Saturn's rings: water ice, from grains of sand to mountains, mostly about 10 m thick (NASA, Cassini)

const pick = (lang, texts) => texts[lang] ?? texts.en;

const el = (tag, cls, content) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (content != null) e.textContent = content;
  return e;
};
const button = (label, press) => {
  const b = el("button", "extra-button", label);
  b.type = "button";
  b.addEventListener("click", () => press(b));
  return b;
};
const canvasOf = (height) => {
  const c = el("canvas", "extra-canvas");
  c.width = 640;
  c.height = height;
  return c;
};

const AU_KM = 149597870.7;

export function initExtras({ THREE, getLang, scene, camera, controls, voyagerPath, restartAt, shapedSphere }) {
  let open = null; // { name, box, step, end }
  const num = (x, digits = 0) => x.toLocaleString(getLang(), { maximumFractionDigits: digits, minimumFractionDigits: digits });

  // each: (card, model) => { step(now)?, end()? }
  const EXTRAS = {
    halley: {
      title: { en: "Countdown to the return", de: "Countdown zur Rückkehr", ja: "次の回帰まで", bg: "До завръщането" },
      fill(card) {
        const big = el("p", "extra-big");
        card.append(big, el("p", "hint", pick(getLang(), { en: "Closest to the Sun again around 28 July 2061 (calculated by JPL; the day can still shift).", de: "Wieder am sonnennächsten Punkt um den 28. Juli 2061 (Berechnung des JPL, der Tag kann sich noch verschieben).", ja: "次の近日点は2061年7月28日ごろ（JPLの計算、日付は変わる可能性があります）。", bg: "Отново най-близо до Слънцето около 28 юли 2061 г. (изчисление на JPL, денят може да се промени)." })));
        const tick = () => {
          const left = Math.max(0, Date.UTC(2061, 6, 28) - Date.now()) / 1000;
          const days = Math.floor(left / 86400);
          const rest = new Date((left % 86400) * 1000).toISOString().slice(11, 19);
          big.textContent = `${num(days)} ${pick(getLang(), { en: "days", de: "Tage", ja: "日", bg: "дни" })} ${rest}`;
        };
        tick();
        return { step: tick };
      },
    },
    paleblue: {
      title: { en: "Where is Voyager 1 today?", de: "Wo ist Voyager 1 heute?", ja: "ボイジャー1号の現在地", bg: "Къде е Вояджър 1 днес?" },
      fill(card) {
        const big = el("p", "extra-big");
        const light = el("p", "");
        card.append(big, light, el("p", "hint", pick(getLang(), { en: "Distance from the Sun, worked out from the JPL path data of this page.", de: "Abstand von der Sonne, berechnet aus den JPL-Bahndaten dieser Seite.", ja: "太陽からの距離。このページのJPL軌道データから計算。", bg: "Разстояние от Слънцето, изчислено от орбиталните данни на JPL." })));
        const tick = () => {
          const path = voyagerPath();
          const jd = Date.now() / 86400000 + 2440587.5;
          let i = path.findIndex((row) => row[0] > jd);
          if (i < 1) i = path.length - 1; // after the last point: along its last stretch
          const [a, b] = [path[i - 1], path[i]];
          const k = (jd - a[0]) / (b[0] - a[0]);
          const au = Math.hypot(...[1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * k));
          big.textContent = `${num(au * AU_KM)} km`;
          const hours = (au * AU_KM) / 299792.458 / 3600;
          light.textContent = pick(getLang(), { en: `A radio signal needs ${num(hours, 1)} hours to get there.`, de: `Ein Funksignal braucht ${num(hours, 1)} Stunden dorthin.`, ja: `電波が届くまで${num(hours, 1)}時間。`, bg: `Радиосигналът пътува ${num(hours, 1)} часа дотам.` });
        };
        tick();
        return { step: tick };
      },
    },
    crab: {
      title: { en: "Hear the pulsar", de: "Pulsar hören", ja: "パルサーを聞く", bg: "Чуй пулсара" },
      fill(card) {
        let audio = null;
        const stop = () => {
          audio?.close();
          audio = null;
        };
        const words = pick(getLang(), { en: ["▶ Play", "■ Stop"], de: ["▶ Abspielen", "■ Stopp"], ja: ["▶ 再生", "■ 停止"], bg: ["▶ Пусни", "■ Стоп"] });
        const play = button(words[0], (b) => {
          if (audio) return stop(), (b.textContent = words[0]);
          audio = new AudioContext();
          // one second with 30 short clicks, repeated: one click for every turn of the neutron star
          const buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
          const data = buffer.getChannelData(0);
          const gap = audio.sampleRate / 30;
          for (let n = 0; n < 30; n++) for (let i = 0; i < 260; i++) data[Math.floor(n * gap) + i] = (Math.random() * 2 - 1) * Math.exp(-i / 45) * 0.5;
          const source = audio.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          source.connect(audio.destination);
          source.start();
          b.textContent = words[1];
        });
        card.append(play, el("p", "hint", pick(getLang(), { en: "One click for every turn: about 30 a second (NASA). Space carries no sound; this is its rhythm made audible.", de: "Ein Klick je Drehung: etwa 30 pro Sekunde (NASA). Im All gibt es keinen Schall, das ist sein Takt hörbar gemacht.", ja: "1回転につき1クリック、毎秒約30回（NASA）。宇宙に音はなく、リズムを音にしたものです。", bg: "Едно щракване на завъртане: около 30 в секунда (NASA). В космоса няма звук; това е ритъмът, направен чуваем." })));
        return { end: stop };
      },
    },
    redspot: {
      title: { en: "The spot shrinks", de: "Der Fleck schrumpft", ja: "縮む大赤斑", bg: "Петното се свива" },
      fill(card, model) {
        const { jupiter, R, centre, east, north } = model.userData.frame;
        const years = [["1880", 41000, "#ffffff"], ["1979", 23300, "#8fd0ff"], ["2014", 16500, "#8fe3b0"]];
        const a = model.userData.spotSize; // half axes of the spot in the map (RED_SPOT)
        const lines = new THREE.Group();
        for (const [, km, color] of years) {
          // only the width is known from the record; the height is drawn as today
          const points = Array.from({ length: 96 }, (_, i) => {
            const t = (i / 96) * Math.PI * 2;
            return centre.clone().addScaledVector(east, Math.cos(t) * a.a * (km / 16500)).addScaledVector(north, Math.sin(t) * a.b * 1.05).normalize().multiplyScalar(R * 1.025).add(jupiter);
          });
          lines.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color })));
        }
        lines.visible = false;
        scene.add(lines);
        const words = pick(getLang(), { en: ["Show the old outlines", "Hide the outlines"], de: ["Frühere Umrisse zeigen", "Umrisse ausblenden"], ja: ["昔の輪郭を表示", "輪郭を隠す"], bg: ["Покажи старите контури", "Скрий контурите"] });
        card.append(button(words[0], (b) => (b.textContent = words[(lines.visible = !lines.visible) ? 1 : 0])));
        for (const [year, km, color] of years) {
          const row = el("p", "extra-row", `${year === "1880" ? pick(getLang(), { en: "late 1800s", de: "Ende 19. Jh.", ja: "19世紀末", bg: "края на XIX в." }) : year}: ${num(km)} km`);
          row.style.color = color;
          card.append(row);
        }
        card.append(el("p", "hint", pick(getLang(), { en: "Widths from NASA. Only the width is compared.", de: "Breiten laut NASA. Verglichen wird nur die Breite.", ja: "幅はNASAによる値。比較は幅だけです。", bg: "Ширини по NASA. Сравнява се само ширината." })));
        return { end: () => scene.remove(lines) };
      },
    },
    pillars: {
      title: { en: "Visible or infrared", de: "Sichtbar oder Infrarot", ja: "可視光と赤外線", bg: "Видима или инфрачервена" },
      fill(card, model) {
        const words = pick(getLang(), { en: ["Visible light (Hubble)", "Near infrared (Webb)", "Automatic"], de: ["Sichtbares Licht (Hubble)", "Nahes Infrarot (Webb)", "Automatisch"], ja: ["可視光（ハッブル）", "近赤外線（ウェッブ）", "自動"], bg: ["Видима светлина (Хъбъл)", "Близка инфрачервена (Уеб)", "Автоматично"] });
        for (const [i, value] of [0, 1, null].entries()) card.append(button(words[i], () => (model.userData.manual = value)));
        card.append(el("p", "hint", pick(getLang(), { en: "Infrared light gets through the dust: the pillars turn half transparent and young stars appear (NASA, Webb 2022).", de: "Infrarotlicht kommt durch den Staub: Die Säulen werden halb durchsichtig, junge Sterne tauchen auf (NASA, Webb 2022).", ja: "赤外線は塵を通り抜け、柱が半透明になり若い星が現れます（NASA、ウェッブ2022年）。", bg: "Инфрачервената светлина минава през праха: стълбовете стават полупрозрачни и се виждат млади звезди (NASA, Уеб 2022)." })));
        return { end: () => (model.userData.manual = null) };
      },
    },
    proxima: {
      title: { en: "A flare hits the planet", de: "Ein Ausbruch trifft den Planeten", ja: "フレアが惑星を襲う", bg: "Изригване удря планетата" },
      fill(card) {
        card.append(
          button(pick(getLang(), { en: "▶ Start the flare", de: "▶ Ausbruch starten", ja: "▶ フレアを起こす", bg: "▶ Пусни изригването" }), () => restartAt(3)),
          el("p", "", pick(getLang(), { en: "On 1 May 2019 Proxima flared for 7 seconds and became about 14,000 times brighter in ultraviolet light.", de: "Am 1. Mai 2019 blitzte Proxima 7 Sekunden lang auf und wurde im Ultravioletten etwa 14.000-mal heller.", ja: "2019年5月1日、プロキシマは7秒間のフレアで紫外線が約1万4千倍に明るくなりました。", bg: "На 1 май 2019 г. Проксима изригна за 7 секунди и стана около 14 000 пъти по-ярка в ултравиолетово." })),
          el("p", "hint", pick(getLang(), { en: "The waves in the picture are an artist's picture (NRAO; MacGregor et al. 2021).", de: "Die Wellen im Bild sind künstlerisch dargestellt (NRAO; MacGregor et al. 2021).", ja: "画面の波は想像図です（NRAO、MacGregor他2021）。", bg: "Вълните са художествено изображение (NRAO; MacGregor и др. 2021)." }))
        );
        return {};
      },
    },
    saturnrings: {
      title: { en: "One piece of ice", de: "Ein Eisbrocken aus der Nähe", ja: "氷のかけらを近くで", bg: "Един леден къс отблизо" },
      fill(card) {
        let chunk = null;
        const remove = () => {
          if (!chunk) return;
          scene.remove(chunk);
          chunk.geometry.dispose();
          chunk.material.dispose();
          chunk = null;
        };
        const words = pick(getLang(), { en: ["▶ Take one out", "■ Put it back"], de: ["▶ Einen herausholen", "■ Zurücklegen"], ja: ["▶ ひとつ取り出す", "■ 戻す"], bg: ["▶ Извади един", "■ Върни го"] });
        card.append(
          button(words[0], (b) => {
            if (chunk) return remove(), (b.textContent = words[0]);
            // a lumpy block with smooth normals and a rough surface
            const geometry = shapedSphere((v) => 1 + 0.2 * Math.sin(v.x * 2.3 + 1) * Math.sin(v.y * 1.9 + v.z) + 0.09 * Math.sin(v.z * 4.3 + v.x * 3.1) * Math.sin(v.y * 3.7 + 2) + 0.03 * Math.sin(v.x * 9.1 + v.y * 5) * Math.sin(v.z * 8.3) - 0.2 * v.y * v.y, 128);
            const material = new THREE.ShaderMaterial({
              vertexShader: "varying vec3 vN; varying vec3 vP; void main() { vN = normalize(normalMatrix * normal); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
              fragmentShader: "varying vec3 vN; varying vec3 vP; void main() { vec3 n = normalize(vN); float d = max(dot(n, normalize(vec3(-0.6, 0.5, 0.6))), 0.0); float frost = 0.5 + 0.5 * sin(vP.x * 23.0) * sin(vP.y * 19.0) * sin(vP.z * 29.0); vec3 c = mix(vec3(0.72, 0.76, 0.82), vec3(0.93, 0.92, 0.9), frost) * (0.12 + 0.95 * d); c += vec3(0.5, 0.6, 0.8) * pow(1.0 - abs(n.z), 3.0) * 0.35; gl_FragColor = vec4(c, 1.0); }",
            });
            chunk = new THREE.Mesh(geometry, material);
            chunk.renderOrder = 10;
            scene.add(chunk);
            b.textContent = words[1];
          }),
          el("p", "hint", pick(getLang(), { en: "The rings are water ice, from grains of sand to pieces as large as mountains, mostly only about 10 m thick (NASA). The shape here is imagined.", de: "Die Ringe sind Wassereis, von Sandkorngröße bis so groß wie Berge, meist nur etwa 10 m dick (NASA). Die Form hier ist ausgedacht.", ja: "環は水の氷で、砂粒から山ほどの大きさまで。厚さは多くが約10m（NASA）。形は想像です。", bg: "Пръстените са воден лед, от песъчинки до късове колкото планини, обикновено само около 10 m дебели (NASA). Формата тук е измислена." }))
        );
        const ahead = new THREE.Vector3();
        return {
          step(now) {
            if (!chunk) return;
            const d = camera.position.distanceTo(controls.target) * 0.45;
            camera.getWorldDirection(ahead);
            chunk.position.copy(camera.position).addScaledVector(ahead, d);
            chunk.scale.setScalar(d * 0.17);
            chunk.rotation.set(now * 0.21, now * 0.33, 0);
          },
          end: remove,
        };
      },
    },
    sgrA: {
      title: { en: "The orbit of a star", de: "Eine Sternbahn abspielen", ja: "星の軌道を再生", bg: "Орбитата на една звезда" },
      fill(card) {
        const c = canvasOf(380);
        card.append(c, el("p", "hint", pick(getLang(), { en: "The star S2 goes round once in 16 years; in May 2018 it came within 20 billion km. Drawn from above its orbit, 1 year = 1 second (ESO, Max Planck).", de: "Der Stern S2 umrundet das Schwarze Loch in 16 Jahren, im Mai 2018 kam er bis auf unter 20 Milliarden km heran. Bahn von oben gezeigt, 1 Jahr = 1 Sekunde (ESO, Max-Planck).", ja: "星S2は16年で一周し、2018年5月に200億km以内まで近づきました。軌道を真上から表示、1年=1秒（ESO、マックス・プランク）。", bg: "Звездата S2 обикаля за 16 години; през май 2018 г. се доближи на под 20 милиарда km. Орбитата е гледана отгоре, 1 година = 1 секунда (ESO, Макс Планк)." })));
        const g = c.getContext("2d");
        const e = 0.88;
        const a = 280;
        const b = a * Math.sqrt(1 - e * e);
        const focus = [320 + a * e, 190];
        const start = performance.now();
        return {
          step() {
            const year = 2018.37 + ((performance.now() - start) / 1000) % 16;
            const M = (((year - 2018.37) / 16) % 1) * 2 * Math.PI;
            let E = M < Math.PI ? M + e / 2 : M - e / 2;
            for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
            const x = focus[0] + a * (Math.cos(E) - e);
            const y = focus[1] - b * Math.sin(E);
            g.clearRect(0, 0, 640, 380);
            g.strokeStyle = "rgba(255,255,255,0.35)";
            g.lineWidth = 2;
            g.beginPath();
            g.ellipse(focus[0] - a * e, 190, a, b, 0, 0, Math.PI * 2);
            g.stroke();
            g.fillStyle = "#000";
            g.strokeStyle = "#ff9a40";
            g.lineWidth = 4;
            g.beginPath();
            g.arc(focus[0], focus[1], 11, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = "#bcd4ff";
            g.beginPath();
            g.arc(x, y, 9, 0, Math.PI * 2);
            g.fill();
            g.font = "26px system-ui";
            g.fillText(`S2 · ${Math.floor(year)}`, 16, 36);
          },
        };
      },
    },
    ringneb: {
      title: { en: "This is how our Sun could end", de: "So könnte unsere Sonne enden", ja: "太陽の最期の姿", bg: "Така може да свърши Слънцето" },
      fill(card) {
        const stages = pick(getLang(), {
          en: ["Today: the Sun as we know it", "In about 5 billion years: a red giant, more than 100 times as wide", "It throws off its outer layers: a glowing shell", "What is left: a white dwarf, as small as the Earth"],
          de: ["Heute: die Sonne, wie wir sie kennen", "In etwa 5 Milliarden Jahren: ein Roter Riese, mehr als 100-mal so breit", "Er stößt seine äußeren Schichten ab: eine leuchtende Hülle", "Was bleibt: ein Weißer Zwerg, so klein wie die Erde"],
          ja: ["現在の太陽", "約50億年後：直径が100倍を超える赤色巨星", "外層を放出し、輝くガスの殻に", "残るのは地球ほどの白色矮星"],
          bg: ["Днес: познатото Слънце", "След около 5 милиарда години: червен гигант, над 100 пъти по-широк", "Изхвърля външните си слоеве: светеща обвивка", "Остава бяло джудже, малко колкото Земята"],
        });
        const c = canvasOf(300);
        const text = el("p", "");
        card.append(c, text, el("p", "hint", pick(getLang(), { en: "Sizes not to scale (NASA).", de: "Größen nicht maßstäblich (NASA).", ja: "大きさは実寸比ではありません（NASA）。", bg: "Размерите не са в мащаб (NASA)." })));
        const g = c.getContext("2d");
        const start = performance.now();
        const glow = (r, inner, outer, alpha = 1) => {
          const f = g.createRadialGradient(320, 150, 0, 320, 150, r);
          f.addColorStop(0, inner);
          f.addColorStop(0.7, outer);
          f.addColorStop(1, "rgba(0,0,0,0)");
          g.globalAlpha = alpha;
          g.fillStyle = f;
          g.fillRect(0, 0, 640, 300);
          g.globalAlpha = 1;
        };
        return {
          step() {
            const t = ((performance.now() - start) / 4000) % 4;
            const i = Math.floor(t);
            const k = t - i;
            g.clearRect(0, 0, 640, 300);
            if (i === 0) glow(34, "#fffbe8", "#ffc640");
            if (i === 1) glow(34 + 140 * Math.min(1, k * 1.4), "#ffd9a0", "#e2481a");
            if (i === 2) {
              g.strokeStyle = `rgba(110,220,200,${1 - k * 0.6})`;
              g.lineWidth = 26;
              g.beginPath();
              g.arc(320, 150, 40 + 100 * k, 0, Math.PI * 2);
              g.stroke();
              glow(60 * (1 - k) + 12, "#ffffff", "#ff9a50");
            }
            if (i === 3) glow(14, "#ffffff", "#bcd4ff");
            text.textContent = stages[i];
          },
        };
      },
    },
    andromeda: {
      title: { en: "The view in our night sky", de: "Blick an unseren Nachthimmel", ja: "地球の夜空から見ると", bg: "Гледката в нощното небе" },
      fill(card) {
        const c = canvasOf(340);
        const slider = el("input", "extra-slider");
        slider.type = "range";
        slider.min = 0;
        slider.max = 100;
        slider.value = 0;
        slider.setAttribute("aria-label", pick(getLang(), { en: "Time", de: "Zeit", ja: "時間", bg: "Време" }));
        card.append(c, slider, el("p", "hint", pick(getLang(), { en: "Imagined: left today, right during a close approach billions of years from now. Whether it comes to that is open.", de: "Künstlerisch: links heute, rechts bei einer nahen Begegnung in Milliarden Jahren. Ob es dazu kommt, ist offen.", ja: "想像図：左は現在、右は数十億年後の接近時。実際に起こるかは未解決です。", bg: "Художествено: вляво днес, вдясно при близка среща след милиарди години. Дали ще се случи, не е ясно." })));
        const g = c.getContext("2d");
        let seed = 1;
        const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        const draw = () => {
          const k = slider.value / 100;
          seed = 7;
          g.fillStyle = "#050915";
          g.fillRect(0, 0, 640, 340);
          const star = (x, y, r, alpha) => {
            g.fillStyle = `rgba(225,232,255,${alpha})`;
            g.fillRect(x, y, r, r);
          };
          for (let i = 0; i < 500; i++) star(random() * 640, random() * 300, random() < 0.06 ? 2.5 : 1.2, 0.3 + random() * 0.6);
          for (let i = 0; i < 2600; i++) {
            const x = random() * 640;
            star(x, 40 + x * 0.32 + (random() + random() + random() - 1.5) * 42, 1.3, 0.1 + random() * 0.35);
          }
          // Andromeda: today a faint smudge, later a second band across the sky
          const w = 16 + 330 * k * k;
          g.save();
          g.translate(440 - 110 * k, 90 + 30 * k);
          g.rotate(-0.55);
          const f = g.createRadialGradient(0, 0, 0, 0, 0, w);
          f.addColorStop(0, `rgba(255,236,200,${0.55 + 0.35 * k})`);
          f.addColorStop(0.35, "rgba(190,200,240,0.28)");
          f.addColorStop(1, "rgba(150,170,230,0)");
          g.scale(1, 0.3);
          g.fillStyle = f;
          g.fillRect(-w, -w, 2 * w, 2 * w);
          g.restore();
          g.fillStyle = "#02040a";
          g.beginPath();
          g.moveTo(0, 340);
          g.lineTo(0, 300);
          for (let x = 0; x <= 640; x += 40) g.lineTo(x, 296 + Math.sin(x * 0.021) * 12);
          g.lineTo(640, 340);
          g.fill();
        };
        slider.addEventListener("input", draw);
        draw();
        return {};
      },
    },
    pds70birth: {
      title: { en: "From dust to planet", de: "Vom Staubkorn zum Planeten", ja: "塵から惑星へ", bg: "От прашинка до планета" },
      fill(card) {
        const stages = pick(getLang(), {
          en: ["Dust grains, finer than a hair", "They stick together into pebbles", "Pebbles become rocks kilometres wide (planetesimals)", "Rocks collide into a planet: millions of years"],
          de: ["Staubkörner, feiner als ein Haar", "Sie haften zu Kieseln zusammen", "Aus Kieseln werden kilometergroße Brocken (Planetesimale)", "Brocken stoßen zu einem Planeten zusammen: Millionen Jahre"],
          ja: ["髪の毛より細い塵の粒", "くっついて小石になる", "小石が数kmの岩塊（微惑星）に", "衝突を重ねて惑星に：数百万年"],
          bg: ["Прашинки, по-фини от косъм", "Слепват се в камъчета", "Камъчетата стават километрични тела (планетезимали)", "Телата се сблъскват в планета: милиони години"],
        });
        const c = canvasOf(300);
        const text = el("p", "");
        card.append(c, text, el("p", "hint", "NASA"));
        const g = c.getContext("2d");
        const grains = Array.from({ length: 160 }, (_, i) => ({ a: i * 2.399, r: 14 + ((i * 53) % 130) }));
        const start = performance.now();
        return {
          step() {
            const t = ((performance.now() - start) / 4000) % 4;
            const i = Math.floor(t);
            const count = [160, 50, 12, 1][i];
            const size = [2, 6, 15, 62][i];
            g.clearRect(0, 0, 640, 300);
            g.fillStyle = ["#d9b48a", "#c29a74", "#a98a6e", "#b98a68"][i];
            for (let n = 0; n < count; n++) {
              const p = grains[n * Math.floor(160 / count)];
              const spin = p.a + t * 0.5;
              const r = i === 3 ? 0 : p.r;
              g.beginPath();
              g.arc(320 + Math.cos(spin) * r * 2, 150 + Math.sin(spin) * r * 0.85, size, 0, Math.PI * 2);
              g.fill();
            }
            text.textContent = stages[i];
          },
        };
      },
    },
  };

  function hide(name) {
    if (!open || (name && open.name !== name)) return;
    open.end?.();
    open.box.remove();
    open = null;
  }
  return {
    hide,
    show(name, model) {
      if (open?.name === name) return;
      hide();
      const extra = EXTRAS[name];
      if (!extra) return;
      const box = el("details", "");
      box.id = "exhibit-extra";
      const card = el("div", "extra-card");
      box.append(el("summary", "", `✦ ${pick(getLang(), extra.title)}`), card);
      document.body.append(box);
      open = { name, box, ...extra.fill(card, model) };
    },
    step(now) {
      open?.step?.(now);
    },
  };
}
