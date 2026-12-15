// A small drawing in the quick guide of a workshop: what the thing is made of, each part with a number and a name beside it.
// Only fixed markup, no data from the visitor.
const ink = "#9fc0ff";
const mark = (n, x, y, tx, ty) =>
  `<path d="M${x} ${y}L${tx} ${ty}" stroke="${ink}" stroke-width=".8" fill="none"/><circle cx="${tx}" cy="${ty}" r="1.3" fill="${ink}"/><circle cx="${x}" cy="${y}" r="5.6" fill="#2a6df4"/><text x="${x}" y="${y + 2.4}" text-anchor="middle" font-size="7" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">${n}</text>`;
const panel = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#2d5fb8" stroke="${ink}" stroke-width=".7"/><path d="M${x + w / 3} ${y}v${h}M${x + (2 * w) / 3} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="${ink}" stroke-width=".4"/>`;

const DRAW = {
  rocket: `<path d="M50 4Q62 16 62 30H38Q38 16 50 4Z" fill="#eef1f8"/><rect x="38" y="30" width="24" height="28" fill="#d9dee8"/><rect x="34" y="58" width="32" height="40" fill="#c9d2e4"/><rect x="38" y="36" width="24" height="12" fill="#ff9b3d"/><rect x="34" y="68" width="32" height="20" fill="#ff9b3d"/><path d="M36 98h28l-4 10H40z" fill="#8d98b0"/><path d="M42 108h16l-8 12z" fill="#ffb347"/>`
    + mark(1, 100, 14, 54, 18) + mark(2, 100, 36, 62, 52) + mark(3, 100, 60, 66, 62) + mark(4, 100, 80, 66, 78) + mark(5, 100, 104, 62, 103),
  satellite: panel(6, 46, 42, 14) + panel(92, 46, 42, 14)
    + `<path d="M48 53h4M88 53h4M70 36V24" stroke="#c9d2e4" stroke-width="2"/><rect x="52" y="36" width="36" height="34" rx="3" fill="#d9a63a"/><rect x="60" y="44" width="20" height="10" rx="2" fill="#55d98f"/><path d="M58 16Q70 30 82 16Z" fill="#e8ecf5"/><rect x="66" y="70" width="8" height="5" fill="#232b42"/><circle cx="70" cy="78" r="5" fill="#232b42" stroke="${ink}"/><path d="M88 64h14" stroke="#c9d2e4" stroke-width="2"/><rect x="100" y="60" width="9" height="9" fill="#c78bff"/>`
    + mark(1, 22, 24, 27, 46) + mark(2, 118, 30, 80, 49) + mark(3, 36, 96, 66, 78) + mark(4, 106, 8, 80, 18) + mark(5, 124, 90, 106, 68),
  rover: `<path d="M34 40h68l6-10H28z" fill="#2d5fb8" stroke="${ink}" stroke-width=".7"/><rect x="30" y="40" width="76" height="22" rx="4" fill="#c9d2e4"/><rect x="38" y="46" width="22" height="10" rx="2" fill="#55d98f"/><path d="M98 40V20" stroke="#c9d2e4" stroke-width="2.5"/><rect x="92" y="13" width="14" height="8" rx="2" fill="#232b42" stroke="${ink}"/><path d="M106 52h14l6 12" stroke="#ffb347" stroke-width="3" fill="none"/>`
    + [40, 68, 96].map((x) => `<circle cx="${x}" cy="76" r="9" fill="#232b42" stroke="#8d98b0" stroke-width="1.5"/><circle cx="${x}" cy="76" r="3" fill="#8d98b0"/>`).join("")
    + mark(1, 20, 98, 40, 82) + mark(2, 20, 16, 44, 33) + mark(3, 14, 56, 40, 51) + mark(4, 122, 8, 106, 17) + mark(5, 128, 42, 124, 58),
  station: `<rect x="10" y="52" width="120" height="4" fill="#c9d2e4"/>`
    + panel(14, 14, 14, 34) + panel(14, 60, 14, 34) + panel(112, 14, 14, 34) + panel(112, 60, 14, 34)
    + `<rect x="52" y="44" width="36" height="20" rx="9" fill="#d9dee8"/><rect x="62" y="44" width="4" height="20" fill="#d9a63a"/><rect x="64" y="26" width="12" height="20" rx="5" fill="#b9c4dc"/><rect x="40" y="28" width="6" height="22" fill="#f2f4fa"/><rect x="94" y="58" width="6" height="22" fill="#f2f4fa"/><circle cx="60" cy="74" r="5" fill="#8d98b0"/><circle cx="60" cy="74" r="2.5" fill="#232b42"/><path d="M98 52L108 36L120 42" stroke="#ffb347" stroke-width="2.5" fill="none"/>`
    + mark(1, 40, 104, 44, 55) + mark(2, 70, 8, 28, 22) + mark(3, 98, 20, 80, 34) + mark(4, 14, 40, 40, 40) + mark(5, 40, 90, 57, 76) + mark(6, 128, 28, 118, 40),
  moonbase: `<path d="M0 84Q70 76 140 86V110H0Z" fill="#8b8d92"/><rect x="40" y="58" width="44" height="18" rx="9" fill="#d9dee8"/><rect x="56" y="44" width="14" height="18" rx="6" fill="#b9c4dc"/><path d="M32 80Q62 36 92 80Z" fill="#a9abb0" opacity=".82"/><path d="M104 76h16l4 8h-24zM122 76h14l4 8h-22z" fill="#2d5fb8" stroke="${ink}" stroke-width=".6"/><rect x="12" y="68" width="12" height="14" fill="#55d98f"/><rect x="26" y="62" width="7" height="20" fill="#ffd23a"/><path d="M118 52l-8 28" stroke="#ffb347" stroke-width="2.5"/><path d="M112 50h12" stroke="#c9d2e4" stroke-width="3"/>`
    + mark(1, 70, 10, 66, 52) + mark(2, 96, 34, 80, 56) + mark(3, 130, 56, 118, 78) + mark(4, 14, 44, 18, 68) + mark(5, 40, 34, 29, 62) + mark(6, 124, 22, 112, 51),
};

const NAMES = {
  rocket: {
    en: ["Payload", "Upper stage", "First stage", "Propellant tanks", "Engines"],
    de: ["Nutzlast", "Oberstufe", "Erststufe", "Treibstofftanks", "Triebwerke"],
    ja: ["ペイロード", "上段", "第1段", "推進剤タンク", "エンジン"],
    bg: ["Полезен товар", "Горна степен", "Първа степен", "Резервоари за гориво", "Двигатели"],
  },
  satellite: {
    en: ["Solar panels", "Battery", "Camera", "Antenna", "Science instruments"],
    de: ["Solarpaneele", "Batterie", "Kamera", "Antenne", "Messgeräte"],
    ja: ["ソーラーパネル", "バッテリー", "カメラ", "アンテナ", "観測機器"],
    bg: ["Слънчеви панели", "Батерия", "Камера", "Антена", "Научни уреди"],
  },
  rover: {
    en: ["Wheels", "Solar panel (or nuclear battery)", "Battery", "Camera on the mast", "Arm with drill and instruments"],
    de: ["Räder", "Solarpanel (oder Atombatterie)", "Batterie", "Kamera am Mast", "Arm mit Bohrer und Messgeräten"],
    ja: ["車輪", "ソーラーパネル(または原子力電池)", "バッテリー", "マストのカメラ", "ドリルと機器のアーム"],
    bg: ["Колела", "Слънчев панел (или ядрена батерия)", "Батерия", "Камера на мачтата", "Рамо с бургия и уреди"],
  },
  station: {
    en: ["Truss", "Solar wings", "Modules", "Radiators", "Docking ports", "Robot arm"],
    de: ["Gitterträger", "Solarflügel", "Module", "Radiatoren", "Andockstutzen", "Roboterarm"],
    ja: ["トラス", "太陽電池パドル", "モジュール", "ラジエーター", "ドッキングポート", "ロボットアーム"],
    bg: ["Ферма", "Слънчеви криле", "Модули", "Радиатори", "Скачващи възли", "Роботизирана ръка"],
  },
  moonbase: {
    en: ["Living modules", "Cover of soil (against radiation)", "Solar field", "Battery", "Reactor (optional)", "Ice mine"],
    de: ["Wohnmodule", "Erdabdeckung (gegen Strahlung)", "Solarfeld", "Batterie", "Reaktor (wahlweise)", "Eis-Mine"],
    ja: ["居住モジュール", "土の覆い(放射線対策)", "太陽電池フィールド", "バッテリー", "原子炉(任意)", "氷の採掘"],
    bg: ["Жилищни модули", "Покривка от почва (срещу радиация)", "Слънчево поле", "Батерия", "Реактор (по избор)", "Мина за лед"],
  },
};

export function partsFigure(kind, lang) {
  const names = (NAMES[kind] ?? {})[lang] ?? NAMES[kind]?.en ?? [];
  const box = document.createElement("div");
  box.className = "rk-parts";
  const art = document.createElement("div");
  art.className = "rk-parts-art";
  art.innerHTML = `<svg viewBox="0 0 140 ${kind === "rocket" ? 122 : 110}" aria-hidden="true">${DRAW[kind] ?? ""}</svg>`;
  const ol = document.createElement("ol");
  for (const n of names) {
    const li = document.createElement("li");
    li.textContent = n;
    ol.append(li);
  }
  box.append(art, ol);
  return box;
}
