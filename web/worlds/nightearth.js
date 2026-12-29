// The Earth at night from 400 km up. The maps say where there are towns, seas and weather; everything finer than their dots of 5 km
// is reckoned: single lamps and street webs where the map is bright, clouds with real height that hide what lies behind them,
// moonlight on their slopes, towns glowing through thin veils, lightning inside the towers. 1 unit = 6.4 km.
import * as THREE from "three";
import { V } from "./kit.js";
import { load } from "./extras.js";
import { FILM, filmNoise } from "./sunfire.js";

export function nightEarth(R, phone) {
  const uniforms = {
    uLights: { value: load(phone ? "earth_lights_4k.jpg" : "earth_lights_8k.jpg") }, uDay: { value: load(phone ? "earth_day_4k.jpg" : "earth_day_8k.jpg") }, uCloud: { value: load("earth_clouds.webp", false) },
    uSun: { value: V(0, -1, 0) }, uMoon: { value: V(0, 1, 0) }, uEye: { value: V(0, 0, 0) }, uSunL: { value: V(0, -1, 0) }, uMoonL: { value: V(0, 1, 0) },
    uTime: { value: 0 }, uStorm: { value: 1 }, uPolar: { value: 0 }, uNoise: { value: filmNoise() },
  };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 256, 160), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: "varying vec3 vP, vN, vW; void main() { vP = position; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform sampler2D uLights, uDay, uCloud; uniform vec3 uSun, uMoon, uEye, uSunL, uMoonL; uniform float uTime, uStorm, uPolar; varying vec3 vP, vN, vW; ${FILM}
      const float R = ${R.toFixed(1)};
      float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      vec3 h32(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
      vec2 place(vec3 d) { return vec2(atan(d.z, -d.x) / 6.2831853 + (d.z < 0.0 ? 1.0 : 0.0), asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5); }
      // how high the clouds stand over a place, 0 to 1 (1 = 15 km)
      float tops(vec3 d, float fine) {
        vec3 w = vec3(noise(d * 34.0), noise(d * 34.0 + 9.0), noise(d * 34.0 + 17.0)) - 0.5;
        float map = textureLod(uCloud, place(normalize(d + w * 0.006)), 0.0).r;
        float big = film4(d * 95.0 + w * 2.6), small = noise(d * 760.0 + w * 9.0) * 0.6 + noise(d * 1750.0 + w * 14.0) * 0.4;
        float c = map * 0.95 + (big - 0.5) * 1.3 - 0.2; c += (small - 0.5) * 0.3 * fine * smoothstep(-0.12, 0.2, c);
        return clamp(c * 1.25, 0.0, 1.0);
      }
      // single lamps strewn over a grid; how many of them burn follows the map
      float lamps(vec2 q, float size, float lum) {
        vec2 c = floor(q / size), f = q / size - c; vec3 h = h32(c + size * 17.0); vec2 o = f - (0.2 + 0.6 * h.xy);
        return step(h.z, lum) * exp(-dot(o, o) * 26.0) * (0.35 + 2.6 * h.x * h.x);
      }
      // streets: the seams between cells
      float streets(vec2 q) {
        vec2 c = floor(q), f = q - c; float a = 9.0, b = 9.0;
        for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 g = vec2(float(i), float(j)); vec2 r = g + 0.12 + 0.76 * h32(c + g).xy - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
        return sqrt(b) - sqrt(a);
      }
      void main() {
        vec3 d = normalize(vP), way = normalize(vP - uEye), n = normalize(vN), eye = normalize(cameraPosition - vW);
        float far = length(vP - uEye), steep = max(-dot(way, d), 0.0), px = length(fwidth(vP)), sun = dot(n, uSun), moon = max(dot(n, uMoon), 0.0), day = smoothstep(-0.06, 0.12, sun);
        float fine = 1.0 - smoothstep(0.35, 1.6, px);
        vec2 uv = place(d);
        // walk down through the layer of the clouds until the eye meets one
        float high = 2.4, slant = 1.0 / max(steep, 0.13), hit = 0.0, cloud = 0.0; vec3 at = d;
        for (int i = 0; i < STEPS; i++) {
          float h = 1.0 - (float(i) + 0.5) / float(STEPS);
          vec3 p = normalize(vP - way * h * high * slant);
          float t = tops(p, i == 0 ? 0.0 : fine), into = t - h * 0.92;
          if (into > 0.0) { at = p; hit = t; break; }
        }
        float ground = tops(d, fine);
        if (hit < 0.001) { at = d; hit = ground; }
        cloud = smoothstep(0.015, 0.34, hit);
        // light on the slopes of the clouds, from the Moon and later from the Sun
        vec3 toMoon = normalize(uMoonL - d * dot(uMoonL, d)), toSun = normalize(uSunL - d * dot(uSunL, d));
        float reach = 0.0011 + px * 0.0008, slopeM = hit - tops(normalize(at + toMoon * reach), fine), slopeS = day > 0.001 ? hit - tops(normalize(at + toSun * reach), fine) : 0.0;
        float bright = clamp(0.62 + slopeM * 3.4, 0.1, 1.7) * (0.5 + 0.65 * hit);
        // the ground by moonlight; the sea is darker, and gleams under the Moon
        vec3 land = texture2D(uDay, uv).rgb; float sea = smoothstep(0.012, 0.06, land.b - land.r);
        float relief = 0.72 + 0.56 * film4(d * 520.0);
        vec3 col = mix(land * vec3(0.55, 0.72, 1.0) * relief * 0.17, vec3(0.0022, 0.0046, 0.0105), sea) * (0.4 + 1.5 * moon);
        col += vec3(0.5, 0.6, 0.8) * sea * 0.16 * pow(max(dot(reflect(-uMoon, n), eye), 0.0), 60.0);
        // towns
        float lat = asin(d.y), band = floor(lat * R / 20.0), lon = atan(-d.z, d.x); vec2 q = vec2(lon * cos((band + 0.5) * 20.0 / R) * R + band * 37.0 * 20.0, lat * R);
        vec3 wob = vec3(noise(d * 900.0), noise(d * 900.0 + 9.0), 0.0) - 0.5;
        vec2 where = uv + wob.xy * 0.00022;
        float lum = dot(texture2D(uLights, where).rgb, vec3(0.4, 0.45, 0.15)), soft = dot(textureLod(uLights, uv, 2.6).rgb, vec3(0.4, 0.45, 0.15));
        lum = max(lum - 0.012, 0.0); soft = max(soft - 0.012, 0.0);
        float l = clamp(lum * 3.2, 0.0, 1.0), near1 = 1.0 - smoothstep(0.12, 0.5, px), near2 = 1.0 - smoothstep(0.3, 1.1, px);
        float dots = lamps(q, 2.5, l * 1.1) * 1.6 + mix(0.2 * l, lamps(q + 0.37, 1.0, l * 0.95), near2) * 1.4 + mix(0.2 * l, lamps(q + 0.71, 0.5, l * 0.85), near1) * 1.3;
        float road = exp(-streets(q / 7.0 + wob.xy * 0.5) * 22.0) * smoothstep(0.02, 0.2, soft * 3.0) * 0.55 + exp(-streets(q / 1.9 + wob.xy) * 8.0) * smoothstep(0.12, 0.6, l) * near2;
        vec3 tone = mix(vec3(1.0, 0.52, 0.17), vec3(1.0, 0.8, 0.55), smoothstep(0.35, 0.7, noise(d * 130.0)) * 0.7 + 0.3 * smoothstep(0.5, 1.0, l));
        vec3 town = tone * (dots * (0.14 + 0.62 * l) + road * (0.10 + 0.42 * l) + lum * lum * 0.8) * 0.8;
        vec3 halo = vec3(1.0, 0.6, 0.28) * soft * 0.16;
        float veil = exp(-hit * 7.0);
        col += town * veil + halo * mix(0.6, 1.5 * exp(-hit * 1.6), cloud);
        // the clouds over it all
        vec3 white = vec3(0.105, 0.128, 0.175) * bright * (0.2 + moon);
        col = mix(col, white + halo * exp(-hit * 2.2) * 1.3, cloud * 0.93);
        col += vec3(0.02, 0.12, 0.05) * uPolar * (0.15 + cloud * bright) * smoothstep(120.0, 260.0, far);
        // lightning: within some towers of cloud, one after the other, the light held back by their own folds
        vec3 cell = floor(at * 30.0), in_ = fract(at * 30.0) - 0.5; float own = h13(cell + 7.0);
        if (own > 0.6 && uStorm > 0.01) {
          float beat = floor(uTime * 2.3 + own * 31.0), k = fract(uTime * 2.3 + own * 31.0), lucky = step(0.8, h13(cell + beat));
          float flick = lucky * exp(-k * 4.5) * (0.55 + 0.45 * sin(k * 70.0)) + lucky * 0.6 * exp(-pow((k - 0.33) * 16.0, 2.0));
          vec3 off = (vec3(h13(cell + beat + 3.0), h13(cell + beat + 5.0), h13(cell + beat + 7.0)) - 0.5) * 0.5; float r2 = dot(in_ - off, in_ - off);
          float folds_ = 0.25 + 1.5 * pow(film4(at * 430.0), 1.5) * (0.5 + hit);
          col += (vec3(0.8, 0.86, 1.0) * exp(-r2 * 150.0) * 2.6 + vec3(0.42, 0.5, 1.0) * exp(-r2 * 34.0)) * flick * folds_ * 5.0 * smoothstep(0.12, 0.6, hit) * uStorm;
        }
        // where the Sun has risen: long shadows, gold on the crests
        vec3 dawn = mix(vec3(1.9, 0.62, 0.2), vec3(1.35, 1.25, 1.12), smoothstep(0.0, 0.25, sun));
        vec3 lit = mix(land * relief, vec3(0.95) * clamp(0.6 + slopeS * 5.0, 0.06, 1.7), cloud * 0.95) * dawn * max(sun + 0.035, 0.0) * 1.7;
        lit += dawn * sea * (1.0 - cloud) * pow(max(dot(reflect(-uSun, n), eye), 0.0), 26.0) * 0.5;
        col = mix(col, lit + vec3(0.02, 0.05, 0.12) * day, day);
        // the air between: more of it towards the edge
        float rim = pow(1.0 - max(dot(n, eye), 0.0), 4.0);
        col = mix(col, (vec3(0.012, 0.026, 0.034) + vec3(0.0, 0.03, 0.012) * uPolar) * (1.0 - day) + vec3(0.2, 0.42, 0.85) * day * 0.8, rim * 0.72);
        gl_FragColor = vec4(max(col, 0.0), 1.0);
        #include <colorspace_fragment>
      }`.replace(/STEPS/g, phone ? "3" : "7"),
  }));
  const back = new THREE.Quaternion();
  // to be called when the ball has been turned: the shader works in the frame of the ground
  const settle = (cam) => {
    ball.updateWorldMatrix(true, false);
    ball.worldToLocal(uniforms.uEye.value.copy(cam.position));
    back.copy(ball.quaternion).invert();
    uniforms.uSunL.value.copy(uniforms.uSun.value).applyQuaternion(back), uniforms.uMoonL.value.copy(uniforms.uMoon.value).applyQuaternion(back);
  };
  return { ball, uniforms, settle };
}
