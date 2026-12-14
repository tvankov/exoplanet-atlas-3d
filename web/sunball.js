// The Sun seen from space: a small white disc with a round, soft glow about it. The disc used to be many times brighter than white, and the
// bloom filter made a square block of it; now the glow is a picture of its own, round at every size.
import * as THREE from "three";

let glowTexture;
const glow = () => {
  if (glowTexture) return glowTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const fade = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, a] of [[0, 1], [0.1, 0.9], [0.16, 0.4], [0.3, 0.13], [0.55, 0.04], [1, 0]]) fade.addColorStop(at, `rgba(255,240,214,${a})`);
  g.fillStyle = fade;
  g.fillRect(0, 0, 256, 256);
  glowTexture = new THREE.CanvasTexture(c);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  return glowTexture;
};

// radius: of the disc, in the units of the scene (the Sun is half a degree wide)
export function sunBall(radius) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.CircleGeometry(radius, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.8, 3.4), toneMapped: false, fog: false })));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: new THREE.Color(1.5, 1.4, 1.25), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  halo.scale.setScalar(radius * 13);
  group.add(halo);
  return group;
}
