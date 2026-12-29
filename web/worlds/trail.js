// The smoke a meteor leaves in the morning sky: two ropes of billowing dust side by side (the hot middle rises and splits the trail),
// lit from the side by the low Sun, swelling and fraying as they age, thick where the rock burst. Reckoned on the graphics chip.
import * as THREE from "three";

const NOISE = `
  float tHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float tNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(tHash(i), tHash(i + vec3(1,0,0)), f.x), mix(tHash(i + vec3(0,1,0)), tHash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(tHash(i + vec3(0,0,1)), tHash(i + vec3(1,0,1)), f.x), mix(tHash(i + vec3(0,1,1)), tHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float tCloud(vec3 p) { return tNoise(p) * 0.55 + tNoise(p * 2.3) * 0.3 + tNoise(p * 5.1) * 0.15; }
`;

// start, burst, end: the way of the rock; the first `share` of it lies before the burst. sun: the way to the Sun.
export function smokeTrail({ start, burst, end, share, sun, phone }) {
  const group = new THREE.Group();
  const shared = { uStart: { value: start }, uBurst: { value: burst }, uEnd: { value: end }, uShare: { value: share }, uSun: { value: sun.clone().normalize() }, uHead: { value: 0 }, uTime: { value: 0 } };
  const shape = new THREE.CylinderGeometry(1, 1, 1, phone ? 20 : 30, phone ? 190 : 320, true);
  // each rope is a dense thread inside a thin veil
  for (const [strand, veil] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
    const material = new THREE.ShaderMaterial({
      uniforms: { ...shared, uStrand: { value: strand }, uVeil: { value: veil } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `uniform vec3 uStart, uBurst, uEnd; uniform float uShare, uHead, uTime, uStrand, uVeil;
        varying vec3 vPlace, vOut, vAlong; varying float vQ, vAge;
        ${NOISE}
        void main() {
          float q = min(position.y + 0.5, uHead), a = atan(position.z, position.x);
          vec3 way = normalize(uBurst - uStart), side = normalize(cross(way, vec3(0.0, 1.0, 0.0))), top = cross(side, way);
          vec3 middle = q < uShare ? mix(uStart, uBurst, q / uShare) : mix(uBurst, uEnd, (q - uShare) / (1.0 - uShare));
          float age = max(0.0, uTime - q * 9.0), grown = sqrt(age);
          // the two ropes drift apart and wind round each other; the wind carries the older parts along
          float wind = sin(q * 46.0 + uStrand * 1.7) * 0.55 + sin(q * 113.0 + uStrand) * 0.3 + sin(q * 271.0) * 0.12;
          middle += top * uStrand * (2.0 + grown * 3.4 + wind * grown * 1.5) + side * wind * grown * 1.2 + vec3(age * 0.75, 0.0, 0.0);
          vec3 ring = side * cos(a) + top * sin(a);
          float knot = exp(-pow((q - uShare) / 0.045, 2.0));
          float thick = 0.9 + grown * 1.35 + knot * (3.5 + grown * 2.2);
          thick *= (0.62 + 0.76 * tCloud(vec3(q * 190.0, cos(a) * 1.3 + uStrand * 9.0, sin(a) * 1.3 + age * 0.12))) * (1.0 + uVeil * 1.25);
          thick *= (0.12 + 0.88 * smoothstep(0.0, 0.05, uHead - q * step(uHead, 0.999))) * smoothstep(0.0, 0.04, q) * (1.0 - 0.7 * smoothstep(0.9, 1.0, q));
          vPlace = middle + ring * thick;
          // (the threads of the smoke run along the way)
          vAlong = vec3(q * 150.0 + uStrand * 7.0, cos(a) * 3.2, sin(a) * 3.2);
          vOut = ring; vQ = q; vAge = age;
          gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
        }`,
      fragmentShader: `uniform vec3 uSun; uniform float uTime, uStrand, uVeil;
        varying vec3 vPlace, vOut, vAlong; varying float vQ, vAge;
        ${NOISE}
        void main() {
          vec3 p = vPlace * 0.085 + vec3(uTime * 0.05, -uTime * 0.03, uStrand * 4.0);
          float body = tCloud(p), towards = tCloud(p + uSun * 0.5);
          // each billow is bright where it turns to the Sun and grey-blue in its own shade
          float lit = clamp(0.62 + (body - towards) * 1.5 + dot(normalize(vOut), uSun) * 0.3, 0.0, 1.0);
          vec3 colour = mix(vec3(0.6, 0.63, 0.74), vec3(1.02, 0.95, 0.87), smoothstep(0.12, 0.9, lit));
          colour = mix(colour, vec3(1.0, 0.7, 0.45), (1.0 - smoothstep(0.3, 1.0, lit)) * 0.12);
          // soft at the rim, frayed by the noise, thinner the older it is
          float face = abs(dot(normalize(vOut), normalize(cameraPosition - vPlace)));
          // fine threads and gaps, and an edge that fades out without a border
          float thread = tCloud(vAlong + vec3(vAge * 0.15, body * 1.5, 0.0)), fine = tCloud(vPlace * 0.3 + uStrand);
          float alpha = pow(face, 1.6) * smoothstep(0.22, 0.78, thread * 0.6 + body * 0.25 + fine * 0.15);
          alpha = clamp(alpha * 1.5, 0.0, 1.0) * mix(0.72, 0.2, uVeil) * (1.0 - 0.35 * smoothstep(8.0, 30.0, vAge));
          alpha *= smoothstep(0.0, 0.3, vAge + 0.06);
          // right behind the rock the dust still glows
          float hot = 1.0 - smoothstep(0.0, 1.1, vAge);
          colour = mix(colour, vec3(1.5, 0.72, 0.28), hot);
          if (alpha < 0.006) discard;
          gl_FragColor = vec4(colour, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const rope = new THREE.Mesh(shape, material);
    rope.frustumCulled = false;
    rope.renderOrder = 2;
    group.add(rope);
  }
  group.visible = false;
  // head: how far the rock has come (0..1); time: seconds since it appeared
  group.userData.set = (head, time) => {
    group.visible = time > 0;
    shared.uHead.value = head;
    shared.uTime.value = Math.max(0, time);
  };
  return group;
}
