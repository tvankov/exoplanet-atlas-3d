// The Sun seen from space: a white disc with a soft glow about it, a warm wider halo and the fine rays a camera lens draws around so
// bright a light (as in the photos from the Moon). The disc is only a few times brighter than white, more made a square block of it in
// the bloom filter; glow and rays are pictures of their own, round at every size.
import * as THREE from "three";

const textures = {};
const picture = (name, draw) => {
  if (textures[name]) return textures[name];
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  draw(c.getContext("2d"));
  textures[name] = new THREE.CanvasTexture(c);
  textures[name].colorSpace = THREE.SRGBColorSpace;
  return textures[name];
};
const round = (g, rgb, stops) => {
  const fade = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  for (const [at, a] of stops) fade.addColorStop(at, `rgba(${rgb},${a})`);
  g.fillStyle = fade;
  g.fillRect(0, 0, 512, 512);
};
const glow = () => picture("glow", (g) => round(g, "255,244,222", [[0, 1], [0.08, 0.95], [0.13, 0.55], [0.22, 0.2], [0.4, 0.07], [0.65, 0.02], [1, 0]]));
const halo = () => picture("halo", (g) => round(g, "255,196,128", [[0, 0.3], [0.2, 0.12], [0.45, 0.04], [1, 0]]));
const rays = () =>
  picture("rays", (g) => {
    g.translate(256, 256);
    g.globalCompositeOperation = "lighter";
    // six long rays and six short ones between them, each fading out to its point
    for (let i = 0; i < 12; i++) {
      const long = i % 2 === 0;
      const reach = long ? 250 : 130;
      const half = long ? 3.2 : 1.8;
      const fade = g.createLinearGradient(0, 0, reach, 0);
      fade.addColorStop(0, `rgba(255,238,205,${long ? 0.75 : 0.45})`);
      fade.addColorStop(0.35, `rgba(255,226,180,${long ? 0.2 : 0.1})`);
      fade.addColorStop(1, "rgba(255,220,170,0)");
      g.save();
      g.rotate((i / 12) * Math.PI * 2 + 0.26);
      g.fillStyle = fade;
      g.beginPath();
      g.moveTo(0, -half);
      g.lineTo(reach, 0);
      g.lineTo(0, half);
      g.fill();
      g.restore();
    }
  });

// radius: of the disc, in the units of the scene (the Sun is half a degree wide)
export function sunBall(radius) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.CircleGeometry(radius, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.9, 3.6), toneMapped: false, fog: false })));
  const layer = (map, size, strength) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: new THREE.Color(strength, strength, strength), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
    sprite.scale.setScalar(radius * size);
    group.add(sprite);
  };
  layer(halo(), 46, 1);
  layer(rays(), 34, 1.1);
  layer(glow(), 15, 1.6);
  return group;
}
