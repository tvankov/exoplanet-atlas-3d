// Fine grain for rock that is seen from close by (walking, later with glasses): the little gas bubbles and crystals of basalt.
// It is laid by the place in the world from three sides, so it does not stretch on any shape, and in two sizes that are turned
// against each other, so that no tile is seen to come round again.
import * as THREE from "three";
import { rand } from "./kit.js";

// one picture of heights: grey is the face of the stone, dark the bubbles, light their rims and the crystals
function grain(n) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const g = canvas.getContext("2d"), pick = rand(911);
  g.fillStyle = "rgb(128,128,128)";
  g.fillRect(0, 0, n, n);
  // (drawn across the edges too, so that the picture repeats without a seam)
  const dot = (x, y, r, from, to) => {
    for (const dx of [-n, 0, n]) {
      for (const dy of [-n, 0, n]) {
        if (x + dx < -r || x + dx > n + r || y + dy < -r || y + dy > n + r) continue;
        const fill = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        fill.addColorStop(0, from);
        fill.addColorStop(0.7, from);
        fill.addColorStop(1, to);
        g.fillStyle = fill;
        g.beginPath();
        g.arc(x + dx, y + dy, r, 0, 6.2832);
        g.fill();
      }
    }
  };
  const k = n / 1024;
  for (let i = 0; i < 90; i++) dot(pick() * n, pick() * n, (30 + pick() * 90) * k, pick() < 0.5 ? "rgba(70,70,70,0.22)" : "rgba(196,196,196,0.2)", "rgba(128,128,128,0)");
  for (let i = 0; i < 14000; i++) {
    const v = Math.round(60 + pick() * 140);
    dot(pick() * n, pick() * n, (1 + pick() * 2.6) * k, `rgba(${v},${v},${v},0.8)`, `rgba(${v},${v},${v},0)`);
  }
  for (let i = 0; i < 1100; i++) {
    const x = pick() * n, y = pick() * n, r = (2.5 + pick() ** 3 * 13) * k;
    dot(x + r * 0.22, y + r * 0.22, r * 1.25, "rgba(205,205,205,0.55)", "rgba(128,128,128,0)");
    dot(x, y, r, "rgba(34,34,34,0.92)", "rgba(100,100,100,0)");
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

// lays the grain on the materials. size: metres of one picture; bump: how deep in metres; tone: how much it shows in the colour
export function rockDetail(phone) {
  const picture = grain(phone ? 512 : 1024);
  return (material, key, { size = 1.6, bump = 0.022, tone = 0.6 } = {}) => {
    const before = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer);
      shader.uniforms.uBasalt = { value: picture };
      shader.vertexShader = "varying vec3 vBasalt;\n" + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
        {
          vec4 where = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            where = instanceMatrix * where;
          #endif
          vBasalt = (modelMatrix * where).xyz;
        }`);
      shader.fragmentShader = `uniform sampler2D uBasalt; varying vec3 vBasalt; float basaltH;
        float basaltAt(vec3 p, vec3 w) {
          return texture2D(uBasalt, p.zy).r * w.x + texture2D(uBasalt, p.xz).r * w.y + texture2D(uBasalt, p.xy).r * w.z;
        }\n` + shader.fragmentShader
        .replace("#include <color_fragment>", `#include <color_fragment>
          {
            vec3 face = normalize(cross(dFdx(vBasalt), dFdy(vBasalt))), w = pow(abs(face), vec3(4.0));
            w /= w.x + w.y + w.z;
            vec3 p = vBasalt / ${size.toFixed(3)};
            float fine = basaltAt(p, w), broad = basaltAt(p.zxy * 0.237 + 0.41, w.zxy);
            float near = 1.0 - smoothstep(9.0, 26.0, length(vViewPosition));
            basaltH = (fine - 0.5 + (broad - 0.5) * 2.2) * near;
            diffuseColor.rgb *= clamp(1.0 + basaltH * ${tone.toFixed(3)}, 0.45, 1.6);
          }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          {
            vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, normal), b = cross(normal, sx);
            float det = dot(sx, a);
            // (where the grain gets finer than a point of the screen its shade would only glitter: there the face stays smooth)
            float sharp = 1.0 - smoothstep(0.0025, 0.011, length(fwidth(vBasalt)) / ${size.toFixed(3)});
            vec3 slope = sign(det) * (dFdx(basaltH) * a + dFdy(basaltH) * b) * sharp * ${bump.toFixed(4)};
            normal = normalize(abs(det) * normal - slope);
          }`);
    };
    material.customProgramCacheKey = () => `rock-grain-${key}`;
    material.needsUpdate = true;
  };
}
