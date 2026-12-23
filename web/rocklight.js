// light for the stones of the young system: seen against the Sun they would be flat black shapes, so they get a soft warm light on the
// side we see and a glowing edge towards the Sun; and one that comes very near the watcher stays small. For Lambert materials.
export function rockLight(material, key) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (s, renderer) => {
    before.call(material, s, renderer);
    s.vertexShader = s.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        transformed *= mix(0.25, 1.0, smoothstep(0.15, 0.9, length((modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz)));
      #endif`
    );
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `{
        vec3 seen = normalize(vViewPosition);
        float fill = 0.25 + 0.75 * max(dot(normal, normalize(vec3(-0.5, 0.6, 0.62))), 0.0);
        outgoingLight += diffuseColor.rgb * vec3(0.85, 0.45, 0.26) * fill * 0.22;
        #if NUM_POINT_LIGHTS > 0
          vec3 toSun = normalize(pointLights[0].position + vViewPosition);
          float edge = pow(1.0 - max(dot(normal, seen), 0.0), 2.0);
          outgoingLight += vec3(1.0, 0.4, 0.09) * edge * (0.08 + 0.62 * clamp(dot(normal, toSun) + 0.55, 0.0, 1.0));
        #endif
      }
      #include <opaque_fragment>`
    );
  };
  material.customProgramCacheKey = () => "rock-" + key;
  return material;
}
