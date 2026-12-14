// The small pictures of the sliders in the workshops: one drawing for each person, module, battery cell and so on, or one drawing that
// changes with the value. Only fixed markup and numbers, so it may be set as innerHTML.
const svg = (box, inner, cls = "") => `<svg${cls ? ` class="${cls}"` : ""} viewBox="0 0 ${box}" aria-hidden="true">${inner}</svg>`;

export const PICT = {
  person: svg("16 24", '<circle cx="8" cy="5" r="4.2" fill="#f2f4fa"/><rect x="3" y="10" width="10" height="9" rx="4" fill="#f2f4fa"/><rect x="4" y="17" width="3" height="7" rx="1.5" fill="#c9d2e4"/><rect x="9" y="17" width="3" height="7" rx="1.5" fill="#c9d2e4"/><rect x="5" y="3.4" width="6" height="3" rx="1.5" fill="#d4a64a"/>'),
  module: svg("40 22", '<rect x="1" y="4" width="38" height="14" rx="7" fill="#d9dee8"/><rect x="9" y="4" width="4" height="14" fill="#d9a63a"/><rect x="27" y="4" width="4" height="14" fill="#d9a63a"/><circle cx="17" cy="11" r="2.2" fill="#6fb0ff"/><circle cx="23" cy="11" r="2.2" fill="#6fb0ff"/>'),
  lab: svg("40 22", '<rect x="1" y="4" width="38" height="14" rx="7" fill="#b9c4dc"/><rect x="8" y="8" width="9" height="6" rx="1" fill="#55dda5"/><rect x="23" y="8" width="9" height="6" rx="1" fill="#55dda5"/><path d="M20 4V0" stroke="#c9d2e4" stroke-width="1.6"/>'),
  panel: svg("24 22", '<path d="M3 2h18l2 13H1z" fill="#2d5fb8" stroke="#9fc0ff"/><path d="M9 2 8 15M15 2l1 13M2 8.5h20" stroke="#9fc0ff" stroke-width=".8" fill="none"/><path d="M12 15v6M8 21h8" stroke="#c9d2e4" stroke-width="1.6"/>'),
  wings: svg("46 22", '<rect x="1" y="3" width="17" height="16" fill="#2d5fb8" stroke="#9fc0ff"/><rect x="28" y="3" width="17" height="16" fill="#2d5fb8" stroke="#9fc0ff"/><path d="M1 11h17M28 11h17M9 3v16M36 3v16" stroke="#9fc0ff" stroke-width=".8"/><path d="M18 11h10" stroke="#c9d2e4" stroke-width="2.5"/>'),
  radiator: svg("16 24", '<rect x="1" y="1" width="14" height="20" rx="1" fill="#f2f4fa"/><path d="M4 2v18M8 2v18M12 2v18" stroke="#b7c0d4"/><path d="M8 21v3" stroke="#c9d2e4" stroke-width="2"/>'),
  battery: svg("14 22", '<rect x="4" y="0" width="6" height="3" fill="#c9d2e4"/><rect x="1" y="3" width="12" height="18" rx="2.5" fill="#55dda5"/><path d="M8 6 4 13h3l-1 5 4-7H7z" fill="#0d1a14"/>'),
  port: svg("22 22", '<circle cx="11" cy="11" r="10" fill="#c9d2e4"/><circle cx="11" cy="11" r="6" fill="#232b42"/><path d="M11 1v4M11 17v4M1 11h4M17 11h4" stroke="#232b42" stroke-width="2"/>'),
  moon: svg("22 22", '<circle cx="11" cy="11" r="10" fill="#cfd3da"/><circle cx="7" cy="8" r="2.6" fill="#a7adb8"/><circle cx="14" cy="14" r="3.2" fill="#a7adb8"/><circle cx="15" cy="6" r="1.5" fill="#a7adb8"/>'),
  month: svg("20 22", '<rect x="1" y="3" width="18" height="18" rx="2.5" fill="#f2f4fa"/><rect x="1" y="3" width="18" height="5" rx="2.5" fill="#ff7a6b"/><path d="M6 1v4M14 1v4" stroke="#c9d2e4" stroke-width="2"/><path d="M4 12h12M4 16h12M7 10v9M13 10v9" stroke="#aab3c8" stroke-width=".9"/>'),
  engine: svg("18 24", '<rect x="5" y="1" width="8" height="6" rx="1" fill="#8d98b0"/><path d="M6 7h6l4 12H2z" fill="#c9d2e4"/><path d="M5 19c1 3 2 4 4 5 2-1 3-2 4-5z" fill="#ffb14a"/>'),
  tank: svg("14 24", '<rect x="1" y="2" width="12" height="20" rx="6" fill="#d9dee8"/><rect x="1" y="12" width="12" height="4" fill="#ff9b3d"/>'),
  cargo: svg("20 20", '<rect x="1" y="1" width="18" height="18" rx="2" fill="#d9a63a"/><path d="M1 7h18M10 1v18" stroke="#7a5a18" stroke-width="1.6"/>'),
};

const EARTH_KM = 6371;
// the Earth and the orbit round it, drawn to scale (up to 40,000 km, 7.3 Earth radii from the centre)
export const orbitPicture = (km) => {
  const r = 6;
  return svg("220 92", `<circle cx="110" cy="46" r="${r}" fill="#3f8fe0"/><circle cx="110" cy="46" r="${((r * (EARTH_KM + km)) / EARTH_KM).toFixed(1)}" fill="none" stroke="#ffc15e" stroke-width="1.2"/>`, "rk-wide");
};
// the Earth with its equator and the orbit tilted against it by the chosen angle
export const tiltPicture = (deg) =>
  svg("220 80", `<circle cx="110" cy="40" r="24" fill="#3f8fe0"/><path d="M62 40h96" stroke="#f2f4fa" stroke-width="1" stroke-dasharray="4 3"/><ellipse cx="110" cy="40" rx="38" ry="7" fill="none" stroke="#ffc15e" stroke-width="2" transform="rotate(${-deg} 110 40)"/>`, "rk-wide");
// a slice of the Earth and the station above it; the height is drawn enlarged (to scale it could hardly be told from the ground)
export const stationPicture = (km) => {
  const y = 50 - ((km - 250) / 350) * 38;
  return svg("220 70", `<path d="M0 70V62Q110 44 220 62V70z" fill="#3f8fe0"/><path d="M110 53V${y.toFixed(1)}" stroke="#a3aec1" stroke-dasharray="3 3"/><g transform="translate(110 ${y.toFixed(1)})"><rect x="-22" y="-5" width="14" height="10" fill="#2d5fb8" stroke="#9fc0ff"/><rect x="8" y="-5" width="14" height="10" fill="#2d5fb8" stroke="#9fc0ff"/><rect x="-9" y="-3" width="18" height="6" rx="3" fill="#d9dee8"/></g>`, "rk-wide");
};
// a wheel, its size in step with the diameter
export const wheelPicture = (cm) => {
  const r = cm * 0.55;
  const spokes = [0, 45, 90, 135].map((a) => `<path d="M${40 - r + 3} 40h${2 * r - 6}" stroke="#8d98b0" stroke-width="2" transform="rotate(${a} 40 40)"/>`).join("");
  return svg("80 80", `<circle cx="40" cy="40" r="${r.toFixed(1)}" fill="none" stroke="#c9d2e4" stroke-width="5" stroke-dasharray="5 2"/>${spokes}<circle cx="40" cy="40" r="4" fill="#d9a63a"/>`, "rk-mid");
};
// a module cut open with its heap of moon dust on it, as thick as chosen (0 to 4 m); rays from the Sun stop in it
export const shieldPicture = (m, label) => {
  const t = m * 6.5;
  return svg("120 56", `<path d="M0 52h120" stroke="#8d8b86" stroke-width="2"/>${m > 0.05 ? `<path d="M${60 - 15 - t * 0.9} 52A${15 + t * 0.9} ${14 + t} 0 0 1 ${60 + 15 + t * 0.9} 52z" fill="#8f8b82"/>` : ""}<circle cx="60" cy="42" r="10" fill="#d9dee8"/><circle cx="60" cy="42" r="4" fill="#6fb0ff"/><path d="M8 4 ${38 - t * 0.4} ${30 - t * 0.6}M30 2 ${50 - t * 0.2} ${24 - t * 0.6}" stroke="#ffc15e" stroke-width="2" stroke-dasharray="4 3" fill="none"/><text x="118" y="14" text-anchor="end" fill="#a3aec1" font-size="10">${label}</text>`, "rk-mid");
};
