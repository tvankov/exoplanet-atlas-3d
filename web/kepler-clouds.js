// The sea of gas cloud of Kepler-16 b, shared by the evening picture (scenes20.js) and the station one walks on (kepler-land.js): soft, deep cloud,
// not a surface. Each ray of sight walks through it and gathers light; towards the suns the thin edges shine. It needs a function noise(vec3)
// declared before it. Lengths are in units of 400 m; cloud tops lie between 0 and about 0.65.
export const CLOUD_GLSL = `
  float cloudHeap(vec2 p) {
    float w = noise(vec3(p * 1.1, 4.0)) - 0.5;
    vec2 q = p + vec2(w, noise(vec3(p * 1.1 + 7.0, 4.0)) - 0.5) * 0.9;
    float big = smoothstep(0.22, 0.82, noise(vec3(q * 0.95, 0.0)));
    return 0.06 + big * 0.38 + noise(vec3(q * 2.4, 2.0)) * 0.16 * (0.3 + big);
  }
  // how thick the gas is at a point: under the heap tops, frayed into billows and wisps (finer only close by)
  float cloudThick(vec3 p, float dist) {
    float under = cloudHeap(p.xz) - p.y;
    if (under < -0.14) return 0.0;
    vec3 q = p * vec3(4.6, 6.0, 4.6);
    float fray = abs(noise(q) * 2.0 - 1.0) * 0.6 + noise(q * 2.3 + 11.0) * 0.4 - 0.5;
    if (dist < 4.0) fray += (noise(q * 4.6 + 3.0) - 0.5) * 0.25 * (1.0 - dist / 4.0);
    fray *= 0.45 + 0.55 * exp(-dist * 0.12); // far away the frays would only flicker
    return clamp((under + fray * 0.22) * 7.5, 0.0, 1.0);
  }
  // eye: height of the eye; slope: how steeply the ray goes down; toward: how much the ray looks at the suns (0 to 1)
  vec3 cloudSea(vec2 from, vec2 dir, float slope, float eye, vec3 sun, float toward, vec3 shade, vec3 body, vec3 lit, vec3 haze, float dither) {
    const float TOP = 0.74;
    float z = max((eye - TOP) / slope, 0.0), zFar = min(eye / slope, 34.0);
    vec3 col = vec3(0.0);
    float left = 1.0;
    vec3 toSun = normalize(vec3(sun.x, max(sun.y, 0.05) + 0.25, sun.z));
    z += dither * max(0.02, z * 0.022);
    for (int i = 0; i < 56; i++) {
      float step_ = max(0.03, z * 0.05);
      vec3 p = vec3(from.x + dir.x * z, eye - slope * z, from.y + dir.y * z);
      float thick = cloudThick(p, z);
      if (thick > 0.001) {
        // how much light reaches this puff: less if there is more gas towards the sun
        float shadowed = cloudThick(p + toSun * 0.09, z) * 0.65 + clamp((cloudHeap(p.xz + toSun.xz * 0.3) - p.y - toSun.y * 0.3) * 5.0, 0.0, 1.0) * 0.55;
        float light = exp(-shadowed * 1.9);
        float high = clamp(p.y / 0.6, 0.0, 1.0);
        vec3 c = mix(shade, body, high * high * 0.7 + 0.3 * light);
        c = mix(c, lit, light * (0.25 + 0.75 * high));
        c += lit * pow(toward, 9.0) * (1.0 - thick) * 0.9;
        c = mix(c, haze, 1.0 - exp(-z * 0.085));
        float a = clamp(thick * step_ * 16.0, 0.0, 1.0);
        col += c * a * left;
        left *= 1.0 - a;
        if (left < 0.03) break;
      }
      z += step_;
      if (z > zFar) break;
    }
    // what lies behind: the dim depth of the gas, lost in haze far away
    vec3 deep = mix(shade * 0.85, haze, 1.0 - exp(-zFar * 0.085));
    return col + deep * left;
  }
`;
