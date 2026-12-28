// The fire under the engines of a rocket: used by the launch of the Saturn V and by the rocket workshop on the island.
import * as THREE from "three";
import { FILM, filmNoise } from "./sunfire.js";

// the tongue of fire under the engines: a white hot core in a sheath that tears into orange flags and thins out to nothing at its end.
// Where it meets the ground (uFloor, height above the pad of the point it comes from) it spreads out sideways.
export function flame() {
  const uniforms = { uTime: { value: 0 }, uPower: { value: 0 }, uLong: { value: 90 }, uNoise: { value: filmNoise() }, uFloor: { value: 10 }, uEdge: { value: new THREE.Vector3(1.25, 0.27, 0.03) }, uMid: { value: new THREE.Vector3(2.3, 1.15, 0.36) }, uCore: { value: new THREE.Vector3(2.6, 2.1, 1.35) }, uEnd: { value: new THREE.Vector3(0.62, 0.16, 0.03) }, uDense: { value: 1 } }, group = new THREE.Group();
  for (const [layer, slim] of [[0, 1], [1, 0.72], [2, 0.42]]) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 150, true).translate(0, -0.5, 0), new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uLayer: { value: layer }, uSlim: { value: slim } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `uniform float uTime, uLong, uSlim, uLayer, uFloor; varying vec3 vP, vN, vW; varying float vSpread; ${FILM}
        void main() {
          float k = -position.y, deep = k * uLong;
          float r = (5.2 + 2.8 * smoothstep(0.0, 9.0, deep) + 3.6 * smoothstep(0.05, 0.5, k) - 4.5 * smoothstep(0.62, 1.0, k)) * mix(1.0, uSlim, smoothstep(0.0, 14.0, deep));
          float n = noise(vec3(position.x * 2.0 + uLayer * 5.0, k * 9.0 - uTime * 7.0, position.z * 2.0)), big = noise(vec3(position.x * 0.8, k * 3.4 - uTime * 3.4 + uLayer * 3.0, position.z * 0.8));
          r += ((n - 0.5) * (0.8 + k * 8.0) + (big - 0.5) * k * 11.0) * uSlim;
          float over = max(0.0, deep - uFloor); vSpread = over / 40.0;
          vP = vec3(position.x, k, position.z); vN = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z));
          vec3 at = vec3(position.x * r, -deep, position.z * r);
          if (over > 0.0) { float run = min(over, 46.0); at = vec3(position.x * (r + run * 0.92), -uFloor + 0.4 + (1.0 - exp(-run * 0.09)) * (2.0 + 5.0 * n), position.z * (r + run * 0.92)); vN = normalize(vN + vec3(0.0, 0.9, 0.0)); }
          vec4 w = modelMatrix * vec4(at, 1.0); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `uniform float uTime, uPower, uLayer, uLong, uDense; uniform vec3 uEdge, uMid, uCore, uEnd; varying vec3 vP, vN, vW; varying float vSpread; ${FILM}
        void main() {
          float k = vP.y;
          vec3 q = vec3(vP.x * 3.0 + uLayer * 7.0, k * uLong * 0.16 - uTime * 11.0, vP.z * 3.0);
          float n = film4(q + film4(q * 0.5) * 1.6), fine = noise(q * 4.0);
          float face = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
          // the end is torn: the further down, the more of it is only single flags
          float torn = smoothstep(0.0, 0.34, n - (k * 1.05 - 0.42)) * smoothstep(1.0, 0.8, k);
          float body = smoothstep(0.02, 0.62, face) * torn * smoothstep(1.0, 0.35, vSpread + (n - 0.5) * 0.7);
          float hot = n * 0.8 + 0.4 + uLayer * 0.12 - k * 0.62 + fine * 0.12 - vSpread * 0.7;
          vec3 col = mix(uEdge, uMid, smoothstep(0.28, 0.72, hot)); col = mix(col, uCore, smoothstep(0.75, 1.1, hot));
          col = mix(col, uEnd, smoothstep(0.55, 1.0, k + (0.5 - n) * 0.5) * 0.75);
          // right under the bells the cool gas of the turbines wraps the flame in a darker coat
          col *= 0.38 + 0.62 * smoothstep(0.0, 11.0, k * uLong + (n - 0.5) * 9.0);
          gl_FragColor = vec4(col * body, body * mix(0.62, 0.5, uLayer * 0.5)) * uPower * uDense;
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    mesh.frustumCulled = false, mesh.renderOrder = 2 + layer, group.add(mesh);
  }
  return { mesh: group, uniforms };
}
