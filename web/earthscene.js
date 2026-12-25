// The scene of the station "Erde" (Entwurf B). It goes on in the world of the scene "Sonne", from its very last picture: while dust, stones
// and heat slowly go and the other worlds become what they are, we stay by our planet: Theia strikes and the Moon gathers; the lava cools, it rains; the sea rises; life in the water; and the Earth of today.
// An artist's picture: nobody has seen the young Earth, sizes and distances are not to scale. What is known (NASA): the Earth formed about
// 4.5 billion years ago; a collision with a body about as large as Mars is the leading explanation of the Moon, not a proven one; zircon
// crystals speak for liquid water by about 4.4 billion years ago; the oldest traces of life are at least 3.5 billion years old, and where
// and how life began is open.
import * as THREE from "three";
import { playSunScene } from "./sunscene.js";
import { makeBurst } from "./burst.js";

const TEXT = {
  de: {
    start: "Staub, Steine und Hitze verschwinden über viele Millionen Jahre",
    early: "Künstlerische Freiheit: Alles im Zeitraffer. Die anderen Planeten werden so gezeigt, wie sie heute aussehen.",
    words: [["MOND"], ["REGEN"], ["OZEAN"], ["LEBEN"], ["DU"]],
    times: ["Noch glühend, vor etwa 4,5 Milliarden Jahren", "Vor etwa 4,4 Milliarden Jahren", "Bald darauf", "Vor mindestens 3,5 Milliarden Jahren", "Milliarden Jahre später", "Heute"],
    notes: [
      "Der Einschlag von Theia ist die führende Erklärung für den Mond, aber nicht bewiesen (NASA).",
      "Künstlerische Freiheit: Wie die junge Erde aussah, weiß niemand.",
      "Wo und wie das Leben begann, ist offen. Gezeigt sind einfache Zellen, stark vergrößert.",
      "Künstlerische Freiheit: Die Kontinente sind in dieser Zeit weit gewandert, ihre Wege zeigen wir nicht. Größen nicht maßstabsgetreu.",
    ],
    next: "Weiter ›",
    more: "Frei erkunden",
    again: "Noch einmal",
    skip: "Überspringen ›",
    sound: "Ton aus",
    soundOn: "Ton an",
  },
  en: {
    start: "Over many millions of years dust, stones and heat go",
    early: "Artistic freedom: all of this in fast motion. The other planets are shown as they look today.",
    words: [["MOON"], ["RAIN"], ["OCEAN"], ["LIFE"], ["YOU"]],
    times: ["Still glowing, about 4.5 billion years ago", "About 4.4 billion years ago", "Soon after", "At least 3.5 billion years ago", "Billions of years later", "Today"],
    notes: [
      "A collision with Theia is the leading explanation of the Moon, not a proven one (NASA).",
      "Artistic freedom: nobody knows what the young Earth looked like.",
      "Where and how life began is open. Simple cells, shown hugely enlarged.",
      "Artistic freedom: the continents travelled far in this time, their paths are not shown. Sizes are not to scale.",
    ],
    next: "Next ›",
    more: "Explore freely",
    again: "Once more",
    skip: "Skip ›",
    sound: "Sound off",
    soundOn: "Sound on",
  },
};

// (all times in seconds from the start)
const HIT = 5.0; // Theia strikes
// before it, lesser rubble rains down on the young Earth, no two alike: when (story time), how hard, where as the eye sees it
// (right, up, towards us), which way it comes from there (the same three), and how long it is seen coming (all come from far
// off and gather speed as the pull of the Earth takes them)
const AFAR = 3.6, LONGER = 1.9;
const STRIKES = [
  [-3.9, 0.45, -0.55, 0.35, 0.72, [-1.6, 0.5, 0.2], 1.0],
  [-3.25, 1.05, 0.5, -0.2, 0.75, [1.0, 0.9, 1.6], 1.3], // (out of the foreground, past our shoulder)
  [-2.35, 0.3, 0.05, 0.75, 0.55, [0.2, 1.5, -0.2], 0.55],
  [-2.0, 0.6, -0.2, -0.62, 0.68, [-0.5, -1.4, 0.5], 0.8],
  [-1.05, 1.2, -0.45, 0.05, 0.8, [1.9, 0.25, 0.15], 1.1], // (a flat one, grazing across)
  [-0.45, 0.35, 0.7, 0.35, 0.45, [1.3, -0.3, -0.8], 0.6],
  [0.55, 0.75, 0.12, 0.3, 0.9, [-0.9, 1.3, 1.1], 0.95],
  [1.35, 0.4, -0.72, -0.3, 0.5, [-1.2, -0.7, -0.9], 0.7], // (from behind the globe)
  [2.1, 0.95, 0.38, -0.55, 0.65, [0.7, -1.5, 0.3], 1.2],
  [2.75, 0.3, -0.15, 0.45, 0.85, [-1.7, -0.1, 0.3], 0.45],
];
const DIVE_IN = 25.6, DIVE_OUT = 33.0; // under water
const FLY_IN = 19.6; // the low flight over the first ocean begins
const END_AT = 45.0;
// under water more time is wanted: meanwhile the story outside, which is not seen, stands still
const HOLD = 29.0, MORE = 6.0;
const told = (x) => (x < HOLD ? x : x < HOLD + MORE ? HOLD : x - MORE);
const LEAD = 5.0; // (so long the young system clears before the story of the Moon begins)
// the Moon is put together: small moons grow in the ring of rubble and fall into the greatest, one after the other (at these moments)
const MERGES = [8.6, 9.4, 10.1, 10.8, 11.5, 12.2];
const PIECES = [0.111, 0.122, 0.133, 0.144, 0.155, 0.166], SEED_MOON = 0.144; // (together they make the Moon: 0.27)
const WORD_AT = [[6.4, 12.6], [13.2, 17.6], [20.2, 24.6], [27.2, 31.8], [40.4, 44.9]];

const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

const NOISE = `
  float hash(vec3 p){ p = fract(p*0.3183099+vec3(0.1,0.2,0.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<OCT;i++){ s+=a*noise(p); p=p*2.03+1.7; a*=0.5; } return s; }`;

const UV = `
  // (the longitude jumps once round: counted both ways, the one without a jump here is taken, or a dashed line shows)
  vec2 uvOf(vec3 n){ float a = atan(n.z, -n.x)/6.2831853, b = fract(a); a = fract(a+0.5)-0.5; return vec2(fwidth(a) <= fwidth(b)+0.0001 ? a : b, asin(clamp(n.y,-1.0,1.0))/3.14159265 + 0.5); }`;
// the weather turns, faster in some bands than in others
const CLOUDS = `
  uniform sampler2D uC;
  vec3 turned(vec3 n, float t, float speed){ float a = t*speed*(1.0 + 0.16*sin(n.y*6.0)); float c = cos(a), s = sin(a); return vec3(c*n.x - s*n.z, n.y, s*n.x + c*n.z); }
  float cloudAt_(vec3 m, float cover){
    vec2 uv = uvOf(m);
    float d = texture2D(uC, uv).r + (texture2D(uC, uv*vec2(4.0,3.0)).g - 0.32)*0.34 + (texture2D(uC, uv*vec2(13.0,9.0)).g - 0.32)*0.13;
    float lo = mix(0.95, 0.27, cover);
    return smoothstep(lo, lo + 0.46, d);
  }`;
const BAKE_FRAG = `
  precision highp float;
  varying vec2 vUv;
  ${NOISE}
  // (round heads, as of heaped cloud: noise folded at its middle)
  float puffs(vec3 p){ float s=0.0, a=0.55; for(int i=0;i<5;i++){ s+=a*abs(noise(p)*2.0-1.0); p=p*2.07+1.3; a*=0.52; } return s; }
  void main(){
    float lon = vUv.x*6.2831853, lat = (vUv.y - 0.5)*3.14159265;
    vec3 n = vec3(-cos(lon)*cos(lat), sin(lat), sin(lon)*cos(lat));
    vec3 m = n + (vec3(fbm(n*2.3), fbm(n*2.3+5.2), fbm(n*2.3+11.7)) - 0.5)*0.3 + (vec3(fbm(n*8.0), fbm(n*8.0+3.1), fbm(n*8.0+8.3)) - 0.5)*0.12;
    // three great storms that wind the clouds into spirals
    for (int i=0; i<4; i++) {
      float k = float(i);
      vec3 c = normalize(vec3(sin(k*2.4+0.6), 0.55*sin(k*4.1+1.0), cos(k*2.4+0.6)));
      float d = length(m - c), a = 2.3*exp(-d*d*11.0);
      m = m*cos(a) + cross(c, m)*sin(a) + c*dot(c, m)*(1.0 - cos(a));
    }
    float heap = fbm(m*vec3(2.4,4.6,2.4) + 3.0), lumps = puffs(m*9.0), crumbs = puffs(m*23.0 + 4.0);
    gl_FragColor = vec4(heap*0.95 + lumps*0.34 + crumbs*0.12 - 0.07, puffs(n*13.0 + fbm(n*9.0)), fbm(m*vec3(5.0,15.0,5.0) + fbm(m*11.0)), 1.0);
  }`;
const SHELL_VERT = `
  uniform vec3 uL;
  varying vec3 vObj, vN, vPos, vSun, vRel, vUp;
  void main(){
    vObj = normalize(position);
    mat3 M = mat3(modelMatrix);
    vN = normalize(M*vObj);
    vSun = normalize(uL*M);
    vUp = normalize(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])*M);
    vec4 p = modelMatrix*vec4(position,1.0); vPos = p.xyz;
    vec4 mv = viewMatrix*p;
    vRel = (mv.xyz - (modelViewMatrix*vec4(0.0,0.0,0.0,1.0)).xyz)/length(M[0]);
    gl_Position = projectionMatrix*mv;
  }`;
// heaps of cloud, lit from the side of the Sun and shaded in their folds
const CLOUD_FRAG = `
  precision highp float;
  varying vec3 vObj, vN, vPos, vSun, vRel, vUp;
  uniform float uT, uCover, uShow, uStorm, uGlow, uHigh;
  uniform vec3 uL;
  ${NOISE}
  ${UV}
  ${CLOUDS}
  void main(){
    vec3 n = normalize(vObj), N = normalize(vN), V = normalize(cameraPosition - vPos);
    float facing = max(dot(N,V), 0.0), sun = dot(N,uL), day = smoothstep(-0.3, 0.65, sun);
    vec3 m = turned(n, uT, mix(0.03, 0.055, uHigh));
    if (uHigh > 0.5) {   // thin torn veils far up
      float w = smoothstep(0.52, 0.82, texture2D(uC, uvOf(m)).b)*uCover;
      gl_FragColor = vec4(vec3(0.78,0.8,0.86)*(day*0.9 + 0.05), w*0.45*uShow*(0.4 + 0.6*facing));
      return;
    }
    float d = cloudAt_(m, uCover);
    if (d < 0.004) discard;
    float near_ = cloudAt_(normalize(m + turned(vSun, uT, 0.03)*0.022), uCover);
    float far_ = cloudAt_(normalize(m + turned(vSun, uT, 0.03)*0.06), uCover);
    float fold = texture2D(uC, uvOf(m)*vec2(9.0,6.0)).g;
    float shade = clamp(0.8 + (d - near_)*0.85 + (d - far_)*0.35 - near_*0.1 + (fold - 0.35)*0.22, 0.25, 1.15);
    vec3 col = mix(vec3(0.2,0.21,0.25), vec3(0.86,0.85,0.86), shade)*mix(1.0, 0.82, uStorm);
    col *= day*vec3(1.34,1.27,1.18) + 0.09;
    col = mix(col, col*vec3(1.1,0.82,0.68), 1.0 - smoothstep(-0.1,0.5,sun));
    col += vec3(0.6,0.17,0.02)*uGlow*(1.0 - day)*(1.0 - d*0.6);      // (the lava below lights them)
    // lightning inside them
    float flash = floor(uT*7.0);
    col += uStorm*vec3(0.35,0.42,0.6)*smoothstep(0.82,0.98,noise(m*4.0 + flash*3.7))*step(0.58, noise(vec3(flash,1.0,2.0)))*d*1.6;
    float a = smoothstep(0.0, 0.9, d)*0.93*uShow*smoothstep(0.02, 0.32, facing);
    gl_FragColor = vec4(col, a);
  }`;
// curtains of rain that hang from the clouds, slanted, falling
const SHOWER_FRAG = `
  precision highp float;
  varying vec3 vObj, vN, vPos, vSun, vRel, vUp;
  uniform float uT, uCover, uShow;
  uniform vec3 uL;
  ${NOISE}
  ${UV}
  ${CLOUDS}
  float drops(vec2 p, float fine){
    float x = p.x*fine + p.y*fine*0.27, k = floor(x), r = hash(vec3(k, fine, 1.0));
    float fall = fract(p.y*(2.4 + r*1.6) + uT*(1.7 + r) + r*7.0);
    return smoothstep(0.5, 0.05, abs(fract(x) - 0.5))*smoothstep(0.0, 0.08, fall)*smoothstep(0.7, 0.15, fall)*step(0.3, r);
  }
  void main(){
    vec3 n = normalize(vObj), N = normalize(vN), V = normalize(cameraPosition - vPos);
    float under = cloudAt_(turned(normalize(n + vUp*0.085), uT, 0.03), uCover);
    float patch_ = smoothstep(0.38, 0.62, noise(vec3(vRel.x*3.2 + vRel.y*0.9, vRel.y*1.1, uT*0.18)));
    float a = under*patch_*smoothstep(0.05, 0.35, dot(N,V))*uShow;
    if (a < 0.004) discard;
    float rain = drops(vRel.xy, 85.0) + 0.7*drops(vRel.xy + 3.3, 150.0);
    float day = smoothstep(-0.25, 0.6, dot(N,uL));
    gl_FragColor = vec4(vec3(0.66,0.72,0.82)*(rain*0.55 + 0.05)*a*(day*0.85 + 0.2), 1.0);
  }`;
// ash and steam that rise from three fire mountains
const PLUME_VERT = `
  uniform float uT, uH, uShow;
  uniform vec3 uSite[3], uWind, uL;
  attribute vec4 aSeed;
  varying float vA, vHeat, vK, vDay;
  void main(){
    vec3 site = uSite[int(aSeed.x*2.999)];
    float age = fract(uT*(0.11 + 0.05*aSeed.y) + aSeed.z);
    vec3 jit = vec3(sin(aSeed.w*91.0), sin(aSeed.w*47.0), sin(aSeed.w*73.0));
    vec3 p = site*(1.01 + 0.2*age) + uWind*age*age*0.34 + jit*(0.012 + 0.07*age);
    vec4 mv = modelViewMatrix*vec4(p, 1.0);
    vA = uShow*smoothstep(0.0,0.08,age)*(1.0 - smoothstep(0.55,1.0,age));
    vHeat = exp(-age*11.0); vK = aSeed.w*19.0;
    vDay = smoothstep(-0.3, 0.6, dot(normalize(mat3(modelMatrix)*site), uL));
    float size = 0.04 + 0.13*age*(0.6 + aSeed.y);
    gl_PointSize = clamp(size*length(modelMatrix[0].xyz)*uH*0.5*projectionMatrix[1][1]/max(-mv.z, 0.02), 1.0, 90.0);
    gl_Position = projectionMatrix*mv;
  }`;
const PLUME_FRAG = `
  precision highp float;
  varying float vA, vHeat, vK, vDay;
  ${NOISE}
  void main(){
    vec2 q = gl_PointCoord - 0.5;
    float puff = fbm(vec3(q*4.5, vK));
    float a = smoothstep(0.5, 0.1, length(q) + (0.5 - puff)*0.35)*vA;
    if (a < 0.004) discard;
    vec3 col = vec3(0.2,0.17,0.16)*(0.5 + puff)*(0.35 + 1.3*vDay*(1.0 - q.y)) + vec3(1.5,0.45,0.05)*vHeat;
    gl_FragColor = vec4(col, a*0.62);
  }`;

const GLOBE_VERT = `
  varying vec3 vObj, vN, vPos, vSunO;
  uniform vec3 uL;
  void main(){ vObj = normalize(position); vN = normalize(mat3(modelMatrix)*vObj); vSunO = normalize(uL*mat3(modelMatrix)); vec4 p = modelMatrix*vec4(position,1.0); vPos = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`;

const GLOBE_FRAG = `
  precision highp float;
  varying vec3 vObj, vN, vPos;
  uniform float uT, uMolten, uSea, uMap, uGreen, uCloud, uStorm, uLights, uSeed, uHot, uWave, uAlpha;
  varying vec3 vSunO;
  uniform vec3 uL, uHit;
  uniform sampler2D uDay, uNight, uSky;
  ${NOISE}
  ${UV}
  ${CLOUDS}
  void main(){
    vec3 n = normalize(vObj), N = normalize(vN), V = normalize(cameraPosition - vPos);
    float facing = max(dot(N,V), 0.0), sun = dot(N, uL), day = smoothstep(-0.12, 0.55, sun);
    vec3 q = n*2.2 + uSeed;
    float h = fbm(q + fbm(q*1.7)*0.9);                 // the lie of the land
    float fine = fbm(n*13.0 + uSeed);
    // bare rock: black and wrinkled, lit from the side
    float early_ = 1.0 - uMap;
    float side = dot(N, normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])));   // (-1: the left edge as we see it)
    float relief = (fine - fbm(normalize(n + vSunO*0.012)*13.0 + uSeed))*3.2;
    vec3 rock = mix(vec3(0.022,0.019,0.019), vec3(0.15,0.105,0.072), smoothstep(0.34,0.72,h*0.6+fine*0.5));
    rock *= clamp(1.0 + relief*1.5, 0.25, 2.4);
    vec3 col = rock;
    // the sea that rises over it, first on the side of the Sun
    float level = mix(0.12, 0.66, uSea);
    float low = h - 0.15*side*early_;
    float water = smoothstep(level+0.012, level-0.012, low) * step(0.001, uSea);
    vec3 deep = mix(vec3(0.008,0.028,0.055), vec3(0.04,0.12,0.17), smoothstep(level-0.1, level, low));
    deep = mix(deep, mix(vec3(0.015,0.09,0.2), vec3(0.03,0.27,0.38), smoothstep(level-0.12, level, low)), smoothstep(17.0, 26.0, uSea*26.0));
    col = mix(col, deep, water);
    float wet = water;
    // the Earth of today: its lands come in warped and drift to where they are
    if (uMap > 0.001) {
      vec3 m = n; // (no warping: the two pictures are laid over one another)
      vec3 photo = texture2D(uDay, uvOf(m)).rgb;
      float sea = smoothstep(0.0, 0.08, photo.b - max(photo.r, photo.g*0.9));
      float lum = dot(photo, vec3(0.3,0.55,0.15));
      vec3 bare = vec3(1.15,0.86,0.6)*lum;
      photo = mix(mix(bare, photo, uGreen), photo, sea);
      float show = uMap; // (slowly: the young sea and its islands fade out, today's lands fade in)
      col = mix(col, photo*1.08, show);
      wet = mix(wet, sea, show);
    }
    // light of the Sun, its glint on the broken water
    vec3 lit = col*(vec3(1.0,0.95,0.86)*day*(1.3 + 0.5*early_) + vec3(0.025,0.03,0.05));
    vec3 H = normalize(uL + V);
    vec3 ripple = vec3(noise(n*55.0 + uT*0.6), noise(n*55.0 + 7.0 - uT*0.5), noise(n*55.0 + 13.0)) - 0.5;
    float gl = max(dot(normalize(N + ripple*0.22),H), 0.0);
    lit += vec3(1.0,0.88,0.66)*(pow(gl, 60.0)*1.1 + pow(max(dot(N,H),0.0), 12.0)*0.14)*wet*day;
    // lava: thin branching veins that glow, the more the younger
    if (uMolten > 0.001) {
      vec3 warp = vec3(noise(n*9.0), noise(n*9.0+3.0), noise(n*9.0+6.0)) - 0.5;
      float r1 = 1.0 - abs(fbm(n*4.2 + warp*0.7 + uSeed)*2.0 - 1.0);
      float r2 = 1.0 - abs(fbm(n*11.0 + warp*0.9 + 4.0)*2.0 - 1.0);
      float where_ = mix(1.0, smoothstep(0.55, -0.35, side), early_);
      float w = smoothstep(0.0, 0.3, uMolten)*where_*(1.0 - water);
      float veins = (smoothstep(0.955, 0.998, r1) + 0.6*smoothstep(0.955, 1.0, r2)*smoothstep(0.7, 0.9, r1))*w;
      float pool = smoothstep(0.7, 0.8, fbm(n*3.1 + 11.0))*smoothstep(0.86, 0.98, r2)*w;
      float heat = clamp((veins + pool)*(0.75 + 0.45*noise(n*30.0 - uT*0.35)), 0.0, 1.0);
      vec3 glow = mix(vec3(0.6,0.05,0.0), vec3(1.0,0.36,0.02), smoothstep(0.2,0.7,heat));
      glow = mix(glow, vec3(1.3,1.0,0.5), smoothstep(0.8,1.0,heat));
      lit = mix(lit, glow*(0.8+0.45*facing), smoothstep(0.03,0.5,heat));
      lit += vec3(0.22,0.045,0.0)*smoothstep(0.82, 0.99, r1)*w;
    }
    // the shadows of the clouds
    float cover = uCloud*early_;
    if (cover > 0.001) lit *= 1.0 - 0.55*cloudAt_(turned(normalize(n + vSunO*0.035), uT, 0.03), cover)*day;
    // the wound where Theia went in
    float near = max(dot(n, uHit), 0.0);
    lit += uHot*vec3(1.4,0.62,0.14)*pow(near, 7.0)*(0.7+0.8*fbm(n*9.0+uT*0.3));
    // the ring of the blow runs round the whole planet
    if (uWave > 0.0) {
      float a = acos(clamp(dot(n, uHit), -1.0, 1.0)) * (0.85 + 0.3*noise(n*6.0));
      lit += vec3(1.6,0.85,0.3)*exp(-pow((a - uWave*1.5)/0.11, 2.0))*exp(-uWave*0.9);
    }
    // the clouds of today, from the picture (those of the early world are a layer of their own)
    if (uCloud > 0.001 && uMap > 0.001) {
      float c = cos(uT*0.035), s = sin(uT*0.035);
      vec3 m = vec3(c*n.x - s*n.z, n.y, s*n.x + c*n.z);
      float amount = clamp(texture2D(uSky, uvOf(m)).r*1.1*smoothstep(0.1,0.6,uMap)*uCloud, 0.0, 0.95);
      lit = mix(lit, vec3(0.9,0.92,0.95)*(day*1.15 + 0.035), amount);
    }
    // the lights of the towns, in the night
    if (uLights > 0.001) {
      vec3 town = texture2D(uNight, uvOf(n)).rgb;
      float t = smoothstep(0.04, 0.45, max(town.r, town.g));
      // (they come on one region after the other, outwards from Europe, each with a short flare)
      float off_ = acos(clamp(dot(n, vec3(0.633,0.766,-0.112)), -1.0, 1.0)) + (noise(n*9.0) - 0.5)*0.35;
      float front = uLights*3.6 - 0.05;
      float on = 1.0 - smoothstep(front - 0.22, front, off_);
      float flare = 1.0 + 2.2*exp(-pow((off_ - front + 0.16)/0.11, 2.0))*(1.0 - smoothstep(0.8, 1.0, uLights));
      lit += vec3(1.0,0.76,0.4)*t*on*flare*(1.0 - smoothstep(-0.2,0.12,sun))*2.9;
    }
    // the air at the edge
    vec3 air = mix(vec3(0.35,0.6,1.0), vec3(1.0,0.42,0.12), uMolten*0.5);
    lit += air*pow(1.0-facing, 3.0)*(1.0 + 0.5*early_*smoothstep(-0.2,0.5,sun))*(0.15 + 0.85*max(smoothstep(-0.3,0.4,sun), uMolten*0.7));
    gl_FragColor = vec4(lit, uAlpha);
  }`;

const HALO_FRAG = `
  precision highp float;
  varying vec3 vObj, vN, vPos;
  uniform float uMolten, uShow;
  uniform vec3 uL;
  void main(){
    vec3 N = normalize(vN), V = normalize(cameraPosition - vPos);
    float d = abs(dot(N,V));                         // (seen from within the shell: 0 at its rim)
    float ring = pow(smoothstep(0.0, 0.5, d), 1.8);
    float side = max(smoothstep(-0.4, 0.5, dot(N,uL)), uMolten*0.6);
    vec3 air = mix(vec3(0.42,0.62,1.0), vec3(1.0,0.36,0.08), uMolten*0.5);
    gl_FragColor = vec4(air*ring*side*0.75*uShow, 1.0);
  }`;

const MOON_FRAG = `
  precision highp float;
  varying vec3 vObj, vN, vPos;
  uniform float uForm, uHot, uAlpha;
  uniform vec3 uL;
  uniform sampler2D uMoon;
  ${NOISE}
  void main(){
    vec3 n = normalize(vObj), N = normalize(vN);
    // it is put together piece by piece: a patch is there when its turn has come
    float turn = fbm(n*3.2)*0.85 + noise(n*11.0)*0.15;
    float left = uForm*1.15 - 0.1 - turn;
    if (left < 0.0) discard;
    vec2 uv = vec2(atan(n.z, -n.x)/6.2831853, asin(clamp(n.y,-1.0,1.0))/3.14159265 + 0.5);
    vec3 col = texture2D(uMoon, uv).rgb * (smoothstep(-0.1,0.7,dot(N,uL))*0.95 + 0.03);
    float crack = 1.0 - abs(fbm(n*7.0)*2.0 - 1.0);
    col += uHot*vec3(1.2,0.4,0.06)*smoothstep(0.82,0.98,crack)*1.4;
    col += vec3(1.3,0.55,0.1)*(1.0 - smoothstep(0.0, 0.09, left))*(1.0 - step(0.999, uForm));
    gl_FragColor = vec4(col, uAlpha);
  }`;

// under water, as the story of the first life: hot springs on black rock, the light from above; small molecules
// join into chains, a skin closes round them, the bubble divides, and at last there are simple cells without a nucleus
// The first ocean, seen on a low flight: a sunrise over the swell, young volcanic islands far off, and at the end down into the water.
// An artist's picture.
const OCEAN_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uD, uDip, uShow, uAspect;
  ${NOISE}
  // the swell: waves with sharp crests and broad troughs; each drags the next along its slope, so no pattern repeats to the eye
  float swell(vec2 p, int waves){
    float a = 1.0, f = 0.62, s = 1.1, h = 0.0, all = 0.0, turn = 0.0;
    for (int i = 0; i < 14; i++) {
      if (i >= waves) break;
      vec2 d = vec2(sin(turn)*0.85, cos(turn));
      float x = dot(d, p)*f + uT*s;
      float w = exp(sin(x) - 1.0);
      p -= d*w*cos(x)*a*0.34;
      h += w*a; all += a;
      a *= 0.79; f *= 1.21; s *= 1.08; turn += 2.4 + 0.3*sin(float(i)*1.7);
    }
    return h/all;
  }
  const float AMP = 1.05;
  float level(vec2 p, int waves){ return (swell(p, waves) - 1.0)*AMP; }
  vec3 sky(vec3 r, vec3 sun, float up, float clouds){
    float y = max(r.y, 0.0);
    vec3 col = mix(vec3(1.0, 0.5, 0.16), vec3(0.62, 0.2, 0.22), smoothstep(0.0, 0.13, y));
    col = mix(col, vec3(0.16, 0.1, 0.27), smoothstep(0.1, 0.3, y));
    col = mix(col, vec3(0.015, 0.035, 0.12), smoothstep(0.25, 0.7, y));
    col *= 0.45 + 0.55*up;
    float s = max(dot(r, sun), 0.0);
    col += vec3(1.0, 0.55, 0.14)*(pow(s, 7.0)*0.4 + pow(s, 60.0)*0.55 + pow(s, 700.0)*0.9)*(0.35 + 0.65*up);
    if (clouds > 0.0) {
      vec2 c = r.xz/(y + 0.09);
      float n = fbm(vec3(c.x*0.75 + uT*0.04, c.y*1.9 - uT*0.02, 1.0)), n2 = fbm(vec3(c.x*0.75 + uT*0.04, c.y*1.9 - 0.3, 1.0));
      float cl = smoothstep(0.44, 0.68, n)*smoothstep(0.02, 0.11, y);
      // (dark hearts, their rims on the side of the sun on fire)
      float rim = clamp((n - n2)*5.0 + 0.35, 0.0, 1.0);
      vec3 cc = mix(vec3(0.075, 0.035, 0.09), vec3(1.0, 0.42, 0.12)*(0.55 + 1.1*pow(s, 4.0)), rim*(1.0 - smoothstep(0.5, 0.85, n)*0.7));
      col = mix(col, cc, cl*0.93);
    }
    return col;
  }
  // a young volcano on the horizon: ridged flanks, its mouth aglow, lava running down, smoke drifting off
  void island(inout vec3 col, vec2 at, float x0, float wide, float tall, float seed){
    float x = (at.x - x0)/wide;
    float rough = (fbm(vec3(x*5.0 + seed, at.y*9.0, seed)) - 0.5)*0.34;
    float body = pow(max(1.0 - abs(x), 0.0), 1.55);
    float top = tall*min(body*(1.0 + rough*1.6), 0.9 + rough*0.25);
    float land = (1.0 - smoothstep(top - 0.0015, top + 0.0015, at.y))*step(0.002, top);
    float ridge = fbm(vec3((x - at.y/tall*x*0.7)*13.0, at.y/tall*3.0, seed + 3.0));
    vec3 rock = mix(vec3(0.028, 0.012, 0.022), vec3(0.2, 0.07, 0.05), smoothstep(0.45, 0.75, ridge)*smoothstep(-0.2, 0.8, -x*sign(x0)));
    float run = x*3.4 + (noise(vec3(at.y*70.0, seed, 0.0)) - 0.5)*0.55;
    float lava = exp(-run*run*90.0)*smoothstep(0.3, 0.85, at.y/tall)*(0.7 + 0.3*noise(vec3(at.y*160.0 + uT*5.0, seed, 1.0)));
    col = mix(col, rock + vec3(1.3, 0.36, 0.03)*lava, land);
    vec2 m = at - vec2(x0, tall*0.9);
    col += vec3(1.0, 0.36, 0.05)*exp(-dot(m, m)/(wide*wide*0.012))*(0.75 + 0.25*sin(uT*8.0 + seed));
    float high = max(m.y, 0.0);
    float lean = (m.x - high*0.9)/(wide*0.1 + high*0.55);
    float puff = fbm(vec3(m.x*55.0 - uT*0.7, m.y*38.0 - uT*1.6, seed));
    float smoke = exp(-lean*lean)*smoothstep(0.0, 0.015, m.y)*(1.0 - smoothstep(0.07, 0.24, m.y))*smoothstep(0.15, 0.85, puff);
    col = mix(col, mix(vec3(0.17, 0.08, 0.1), vec3(0.95, 0.34, 0.08), exp(-high*55.0)), clamp(smoke*0.95, 0.0, 0.7));
  }
  void main(){
    vec2 q = (vUv - 0.5)*vec2(uAspect, 1.0);
    float dip = uDip*uDip*(3.0 - 2.0*uDip);
    float horizon = 0.08 + dip*0.62;                 // (the eye tips down as it comes to the water)
    float high = mix(1.5, 0.55, dip);
    float sway = sin(uT*0.9)*0.008;
    vec3 rd = normalize(vec3(q.x + q.y*sway, q.y - horizon - q.x*sway, 0.85));
    float rise = smoothstep(-0.3, 5.5, uD);
    vec3 sun = normalize(vec3(0.0, mix(-0.01, 0.14, rise), 1.0));
    float up = smoothstep(-0.2, 3.0, uD);
    vec3 ro = vec3(0.0, high, uT*3.2);
    vec2 at = rd.xy/max(rd.z, 0.1);                  // (the picture of the far sky: across, and up from the horizon)
    float wide = max(uAspect*0.55, 0.23);
    vec3 col = vec3(0.0);
    float water = smoothstep(0.0015, -0.0015, rd.y);
    if (water < 1.0) {
      col = sky(rd, sun, up, 1.0);
      // the sun itself, a little flattened while low, and its rays
      vec2 o = at - sun.xy/sun.z; o.y *= mix(1.25, 1.0, rise);
      float r = length(o);
      col = mix(col, mix(vec3(1.25, 1.2, 1.05), vec3(1.2, 1.02, 0.6), smoothstep(0.02, 0.048, r)), 1.0 - smoothstep(0.044, 0.052, r));
      col += vec3(1.0, 0.8, 0.4)*exp(-max(r - 0.046, 0.0)*38.0)*0.45*up;
      float a = atan(o.y, o.x);
      float rays = pow(noise(vec3(cos(a)*7.0, sin(a)*7.0, uT*0.35)), 3.0) + 0.5*pow(noise(vec3(cos(a)*19.0, sin(a)*19.0, uT*0.6 + 5.0)), 3.0);
      col += vec3(1.0, 0.66, 0.24)*rays*exp(-r*4.2)*smoothstep(0.045, 0.09, r)*0.75*up;
      island(col, at, -wide*0.7 - uD*0.008, 0.2, 0.135, 1.0);
      island(col, at, wide*0.82 + uD*0.016, 0.12, 0.075, 8.0);
    }
    if (water > 0.0) {
      vec3 dn = normalize(vec3(rd.x, min(rd.y, -0.0016), rd.z));
      // where the eye meets the water: between the highest a wave can be and the deepest, by ever better guesses
      float ta = min((0.0 - ro.y)/dn.y, 160.0), tb = min((-AMP - ro.y)/dn.y, 190.0), t = ta;
      float ha = ro.y + dn.y*ta - level(ro.xz + dn.xz*ta, 4), hb = ro.y + dn.y*tb - level(ro.xz + dn.xz*tb, 4);
      for (int i = 0; i < 8; i++) {
        t = mix(ta, tb, clamp(ha/(ha - hb + 0.00001), 0.0, 1.0));
        float h = ro.y + dn.y*t - level(ro.xz + dn.xz*t, 4);
        if (h < 0.0) { tb = t; hb = h; } else { ta = t; ha = h; }
      }
      vec3 p = ro + dn*t;
      float e = 0.025 + t*0.0045;
      int fine = t < 12.0 ? 13 : t < 35.0 ? 9 : 6;
      float h = level(p.xz, fine), hx = level(p.xz + vec2(e, 0.0), fine), hz = level(p.xz + vec2(0.0, e), fine);
      vec3 n = normalize(vec3(h - hx, e, h - hz));
      // fine ripples, so that the near water is water and not oil
      vec2 w1 = mat2(0.8, 0.6, -0.6, 0.8)*p.xz, w2 = mat2(0.28, -0.96, 0.96, 0.28)*p.xz;
      n.xz += (vec2(noise(vec3(w1*2.7 + uT*1.1, uT*0.7)), noise(vec3(w2*2.9 - uT*1.3, uT*0.6 + 4.0))) - 0.5)*0.34*(1.0 - smoothstep(6.0, 30.0, t))
            + (vec2(noise(vec3(w2*7.1 + uT*2.1, uT)), noise(vec3(w1*6.7 - uT*1.7, uT + 9.0))) - 0.5)*0.17*(1.0 - smoothstep(3.0, 14.0, t));
      n = normalize(n);
      n = normalize(mix(n, vec3(0.0, 1.0, 0.0), smoothstep(25.0, 140.0, t)*0.85));
      vec3 v = -dn, r = reflect(dn, n); r.y = abs(r.y);
      float fres = 0.02 + 0.98*pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
      float crest = clamp(h/AMP + 1.0, 0.0, 1.0);
      vec3 deep = vec3(0.008, 0.05, 0.085) + vec3(0.0, 0.11, 0.12)*crest;
      // the light shines through the thin crests
      float thin = pow(crest, 3.0)*pow(max(dot(dn, sun)*0.5 + 0.5, 0.0), 5.0)*clamp(1.0 - n.y*n.y*0.6, 0.0, 1.0);
      deep += vec3(0.04, 0.55, 0.4)*thin*1.5*up;
      // (the near water mirrors the glow low in the sky more than the dark above it, or the foreground goes black)
      vec3 sea = mix(deep, sky(normalize(vec3(r.x, r.y*0.45, r.z)), sun, up, t < 45.0 ? 1.0 : 0.0), min(fres + 0.14*(1.0 - smoothstep(4.0, 16.0, t)), 1.0));
      float s = max(dot(r, sun), 0.0);
      sea += vec3(1.0, 0.7, 0.28)*(pow(s, 180.0)*1.6 + pow(s, 1400.0)*5.0)*up;
      sea += vec3(1.0, 0.82, 0.55)*smoothstep(0.78, 0.95, noise(vec3(p.xz*24.0, uT*4.0)))*pow(s, 30.0)*2.0*up*smoothstep(3.0, 7.0, t)*(1.0 - smoothstep(10.0, 40.0, t));
      // haze towards the horizon
      sea = mix(sea, sky(vec3(dn.x, 0.002, dn.z), sun, up, 0.0)*0.82, smoothstep(30.0, 150.0, t));
      col = mix(col, sea, water);
    }
    // (at the last the water closes over the eye)
    col = mix(col, vec3(0.008, 0.09, 0.15), smoothstep(0.62, 1.0, uDip));
    col *= 1.0 - 0.25*dot(q, q);
    col = col/(1.0 + max(col - 0.82, 0.0));
    col *= mix(0.55, 1.0, smoothstep(0.0, 0.2, vUv.y)); // (the lines of text below stay readable)
    gl_FragColor = vec4(col, uShow);
  }`;

const SEA_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uD, uShow, uAspect;
  ${NOISE}
  float one(float k){ return fract(sin(k*78.233)*43758.5453); }
  float seg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa - ba*clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.0,1.0)); }
  vec2 Q, SZ;                          // the point in units of the height; where (0..1) lies in them
  vec2 at_(float u, float v){ return vec2(u*uAspect, v); }
  // a ball of glass: thin bright rim, clear inside, the light caught above
  void glass(inout vec3 col, vec2 c, float r, vec3 tint, float alpha){
    vec2 d = Q - c; float l = length(d)/r;
    if (l > 2.0 || alpha <= 0.0) return;
    float edge = 1.0 - smoothstep(0.94, 1.04, l);
    float rim = pow(clamp(l,0.0,1.0), 5.0);
    float lit = 0.18 + 0.82*pow(clamp(dot(d/(l*r + 1e-5), vec2(0.3,0.95))*0.5 + 0.5, 0.0, 1.0), 2.0);
    col = mix(col, col*0.78 + tint*0.07, edge*alpha*0.75);
    col += tint*(rim*0.6*edge*lit + exp(-abs(l-1.0)*7.0)*0.07)*alpha;
    col += vec3(0.95,0.98,1.0)*exp(-dot(d/r - vec2(0.32,0.46), d/r - vec2(0.32,0.46))*55.0)*alpha*0.7;
    col += vec3(1.0,0.82,0.55)*exp(-dot(d/r + vec2(0.3,0.45), d/r + vec2(0.3,0.45))*14.0)*alpha*0.3;
  }
  // (sharp ridges and deep folds)
  float crag(vec2 g){ float s=0.0, a=0.55; vec3 p = vec3(g, 1.0); for(int i=0;i<4;i++){ float r = 1.0 - abs(noise(p)*2.0 - 1.0); s += a*r*r; p = p*2.13 + 1.9; a *= 0.5; } return s; }
  // the black rock, lumpy, lit from above
  void rock(inout vec3 col, float top, vec2 grain, float haze, float warm){
    float inside = smoothstep(0.004, -0.004, Q.y - top);
    if (inside <= 0.0) return;
    vec2 g = Q*grain;
    float h = crag(g), hu = crag(g + vec2(0.09, 0.13)), fine = fbm(vec3(g*5.3, 7.0));
    float light = clamp((h - hu)*4.2 + (fine - 0.45)*1.1, -0.3, 1.0);
    vec3 c = vec3(0.008,0.014,0.022) + vec3(0.13,0.2,0.24)*pow(max(light, 0.0), 1.3) + vec3(0.03,0.035,0.04)*fine*fine + vec3(0.02,0.04,0.055)*h*h;
    float deep = top - Q.y;
    c += vec3(0.2,0.42,0.52)*exp(-deep/0.018)*(0.35 + 0.65*fine);          // the edge that catches the light
    c *= 1.0 - 0.45*smoothstep(0.05, 0.4, deep);
    float web = 1.0 - abs(noise(vec3(Q*21.0 + h*0.8 + vec2(uT*0.21, 0.0), uT*0.55))*2.0 - 1.0);
    c += vec3(0.1,0.24,0.27)*pow(web, 9.0)*exp(-deep/0.11)*(1.0 - haze);   // (dancing lines of light)
    float crack = pow(1.0 - abs(noise(vec3(g*3.4 + h*2.0, 3.0))*2.0 - 1.0), 30.0)*smoothstep(0.62, 0.82, noise(vec3(g*0.9, 9.0)))*smoothstep(0.6, 0.15, vUv.x);
    c += vec3(1.1,0.4,0.06)*crack*warm*(0.7 + 0.3*sin(uT*1.3 + h*20.0));
    col = mix(col, mix(c, col, haze), inside);
  }
  void main(){
    float zoom = 1.0 - 0.0035*uD;                   // (the eye goes slowly nearer)
    vec2 v = (vUv - vec2(0.5,0.45))*zoom + vec2(0.5,0.45);
    Q = vec2(v.x*uAspect, v.y);
    float S = clamp(uAspect*1.05, 0.56, 1.0);       // (how large things are on a narrow screen)
    vec2 sun = at_(0.64, 1.06);
    vec2 toSun = Q - sun;
    // water
    vec3 col = mix(vec3(0.002,0.014,0.03), vec3(0.012,0.16,0.27), pow(v.y, 1.5));
    col += vec3(0.2,0.45,0.55)*exp(-dot(toSun,toSun)*5.0);
    // the surface seen from below
    if (v.y > 0.8) {
      float far = 1.0/(1.075 - v.y);
      vec2 w = vec2((Q.x - sun.x)*far*2.2, far*2.6);
      float wave = noise(vec3(w + vec2(uT*0.35, -uT*0.2), uT*0.3))*0.65 + noise(vec3(w*2.7 - uT*0.3, uT*0.4))*0.35;
      float bright = pow(smoothstep(0.42, 0.85, wave), 2.0);
      col = mix(col, vec3(0.05,0.2,0.3) + vec3(0.75,0.88,0.9)*bright, smoothstep(0.8, 0.98, v.y)*0.75);
    }
    // the shafts of light
    float a = atan(toSun.x, -toSun.y);
    float ray = noise(vec3(a*16.0, uT*0.25, 1.0))*0.6 + noise(vec3(a*41.0, uT*0.45, 5.0))*0.4;
    col += vec3(0.55,0.75,0.7)*smoothstep(0.45, 0.92, ray)*exp(-length(toSun)*2.1)*0.6;
    col += vec3(1.3,1.1,0.75)*exp(-dot(toSun - vec2(0.0,-0.075), toSun - vec2(0.0,-0.075))*90.0);
    // a far ridge in the haze, then the slope with its springs
    float n1 = fbm(vec3(Q.x*4.0, 2.0, 0.0)), n2 = fbm(vec3(Q.x*9.0, 5.0, 0.0));
    float teeth = (abs(noise(vec3(Q.x*31.0, 4.0, 0.0))*2.0 - 1.0) - 0.4)*0.035 + (noise(vec3(Q.x*75.0, 8.0, 0.0)) - 0.5)*0.014;
    rock(col, mix(0.62, 0.1, smoothstep(0.15, 0.95, v.x)) + (n1 - 0.45)*0.22, vec2(9.0), 0.55, 0.0);
    float tall = 1.0 - smoothstep(0.55, 1.2, uAspect);           // (a narrow screen: the slope lies flatter)
    float slope = mix(0.6 - 0.14*tall, 0.02 + 0.08*tall, smoothstep(0.04, 0.72 + 0.28*tall, v.x)) + (n1 - 0.45)*0.1 + (n2 - 0.45)*0.09 + teeth;
    // the chimneys of the springs stand on it
    vec3 vx = vec3(0.09, 0.27, 0.43);
    for (int i=0; i<3; i++) {
      float x = vx[i];
      slope += (0.15 - 0.03*float(i))*(1.0 - 0.4*tall)*exp(-pow((v.x - x)*uAspect/(0.028*S + 0.014*tall), 2.0))*(0.8 + 0.4*noise(vec3(Q*40.0, float(i))));
    }
    rock(col, slope, vec2(14.0), 0.06, 1.0);
    // smoke and glow of the springs
    for (int i=0; i<3; i++) {
      float x = vx[i], f = float(i);
      float tall2 = 1.0 - smoothstep(0.55, 1.2, uAspect);
      float base = mix(0.6 - 0.14*tall2, 0.02 + 0.08*tall2, smoothstep(0.04, 0.72 + 0.28*tall2, x)) + (fbm(vec3(x*uAspect*4.0, 2.0, 0.0)) - 0.45)*0.1 + (fbm(vec3(x*uAspect*9.0, 5.0, 0.0)) - 0.45)*0.09 + (0.15 - 0.03*f)*(1.0 - 0.4*tall2);
      vec2 mouth = at_(x, base);
      vec2 d = Q - mouth;
      col += vec3(0.85,0.3,0.05)*exp(-dot(d*vec2(1.0,2.2), d*vec2(1.0,2.2))/(0.00022*S))*(0.75 + 0.25*noise(vec3(uT*3.0, f, 0.0)));
      if (d.y > -0.01 && d.y < 0.52 && abs(d.x) < 0.05 + d.y*0.62) {
        float wide = 0.014*S + d.y*0.17*S;
        float bend = (noise(vec3(d.y*7.0 - uT*0.8, f*9.0, 0.0)) - 0.5)*d.y*0.45;
        float body = exp(-pow((d.x - bend - d.y*0.06)/wide, 2.0));
        float puff = fbm(vec3(d.x*24.0, d.y*17.0 - uT*1.3, f*7.0 + uT*0.2))*0.72 + noise(vec3(d.x*63.0, d.y*44.0 - uT*3.2, f*3.0))*0.28;
        float smoke = clamp(body*smoothstep(0.24, 0.62, puff)*1.9, 0.0, 1.0)*smoothstep(0.52, 0.12, d.y)*smoothstep(-0.01, 0.02, d.y);
        vec3 soot = vec3(0.008,0.012,0.017) + vec3(0.1,0.17,0.2)*pow(smoothstep(0.42, 0.75, puff), 2.0)*(0.25 + d.y*1.6); // (the tops of the clouds catch the light)
        col = mix(col, mix(vec3(0.3,0.12,0.04), soot, smoothstep(0.0, 0.07, d.y)), smoke*0.92);
      }
    }
    // specks and bubbles
    for (int L=0; L<3; L++) {
      float f = float(L);
      vec2 g = Q*(19.0 + 13.0*f) + vec2(sin(uT*0.2+f)*0.6 - uT*0.06, -uT*(0.25 + 0.12*f));
      vec2 c = floor(g), d = fract(g) - 0.5;
      float r = hash(vec3(c, f));
      float l = length(d - (r-0.92)*3.0);
      col += vec3(0.5,0.7,0.74)*step(0.8,r)*smoothstep(0.05 + 0.2*step(1.5,f)*r*r, 0.0, l)*(0.3 - 0.11*f);
    }
    // molecules: atoms that find each other, one after the other
    for (int m=0; m<4; m++) {
      float k = float(m);
      vec2 home = at_(m==0 ? 0.14 : m==1 ? 0.3 : m==2 ? 0.13 : 0.42, m==0 ? 0.53 : m==1 ? 0.39 : m==2 ? 0.26 : 0.19);
      home += vec2(sin(uT*0.35 + k*2.0), cos(uT*0.28 + k))*0.012 + vec2(uD*0.004, 0.0);
      if (length(Q - home) > 0.32*S) continue;
      float born = 0.2 + k*0.55;
      vec2 prev = home, fork_ = home;
      float turn = -0.5 + one(k + 3.0)*1.0;
      vec2 p = home + vec2(-0.11*S, 0.0);
      for (int i=0; i<8; i++) {
        float j = float(i);
        float seen = smoothstep(0.0, 0.7, uD - born - j*0.28);
        if (i > 0) {
          turn += (one(k*13.0 + j) - 0.5)*2.1;
          turn *= 0.7;
          p = (i == 6 ? fork_ : prev) + vec2(cos(turn + (i == 6 ? 1.5 : 0.0)), sin(turn + (i == 6 ? 1.5 : 0.0)))*0.041*S;
        }
        // (it comes flying in from the side before it binds)
        vec2 now = p + (vec2(one(j + k*7.0), one(j*3.0 + k)) - 0.5)*(1.0 - seen)*0.13 + vec2(sin(uT*1.1 + j), cos(uT*0.9 + j*2.0))*0.0025;
        if (i > 0 && seen > 0.0) col += vec3(0.5,0.78,0.85)*exp(-seg(Q, i == 6 ? fork_ : prev, now)/(0.0022*S))*0.55*smoothstep(0.7,1.0,seen);
        float r = (0.011 + 0.01*one(j*5.0 + k))*S;
        glass(col, now, r, vec3(0.6,0.85,0.95), min(1.0, seen*1.6));
        if (one(j + k*3.0) > 0.72) col += vec3(1.0,0.55,0.12)*exp(-dot(Q-now,Q-now)/(r*r*0.3))*seen*0.6;
        if (i == 2) fork_ = now;
        prev = now;
      }
    }
    // bubbles with a skin, a glow inside; the greatest divides
    for (int i=0; i<4; i++) {
      float k = float(i);
      float born = 3.0 + k*0.55;
      float g = smoothstep(born, born + 1.3, uD);
      if (g <= 0.0) continue;
      vec2 c = at_(i==0 ? 0.47 : i==1 ? 0.3 : i==2 ? 0.63 : 0.52, i==0 ? 0.485 : i==1 ? 0.575 : i==2 ? 0.385 : 0.62);
      c += vec2(sin(uT*0.45 + k*3.0), cos(uT*0.37 + k))*0.012;
      float r = (i==0 ? 0.058 : i==1 ? 0.03 : i==2 ? 0.026 : 0.021)*S*g;
      float part = i==0 ? smoothstep(6.0, 8.6, uD) : 0.0;
      vec2 apart = vec2(r*1.25*part, r*0.25*part);
      r *= 1.0 - 0.2*part;
      for (int h=0; h<2; h++) {
        if (h == 1 && part <= 0.001) break;
        vec2 cc = c + apart*(h == 0 ? -1.0 : 1.0);
        vec2 d = Q - cc;
        if (length(d) > r*3.0) continue;
        glass(col, cc, r, vec3(0.72,0.92,1.0), g);
        float core = length(d)/r;
        float spark = 0.6 + 0.4*noise(vec3(d/r*5.0, uT*0.8 + k));
        col += vec3(1.5,0.75,0.18)*(exp(-core*core*14.0) + 0.3*exp(-core*core*3.0))*spark*smoothstep(born + 0.8, born + 1.8, uD);
      }
    }
    // the first cells: rods and balls, filled with grains, some with fine hairs; no nucleus
    for (int i=0; i<11; i++) {
      float k = float(i);
      float born = 6.6 + k*0.34;
      float g = smoothstep(born, born + 1.6, uD);
      if (g <= 0.0) continue;
      vec2 c = at_(0.5 + 0.46*one(k*3.1 + 0.4), 0.2 + 0.56*one(k*7.7 + 1.3));
      float great = i == 0 ? 1.0 : 0.0;
      if (i == 0) c = at_(0.76, 0.27);
      if (i == 1) c = at_(0.8, 0.66);
      c += vec2(sin(uT*(0.25+0.2*one(k)) + k), cos(uT*(0.2+0.2*one(k*2.0)) + k*2.0))*0.015 + vec2((1.0 - g)*-0.07, 0.0);
      float turn = 0.45 + (one(k*11.0) - 0.5)*1.6 + sin(uT*0.3 + k)*0.12;
      float len = (great > 0.5 ? 0.098 : i == 1 ? 0.07 : 0.019 + 0.028*one(k*5.0))*S, wid = len*(great > 0.5 ? 0.4 : 0.32 + 0.3*one(k*9.0));
      vec2 d = Q - c;
      if (length(d) > len*2.3) continue;
      vec2 ax = vec2(cos(turn), sin(turn));
      vec2 l = vec2(dot(d, ax), dot(d, vec2(-ax.y, ax.x)));
      l.y += sin(l.x/len*2.5 + uT*1.4 + k)*wid*0.07;
      float e = length(vec2(max(abs(l.x) - len*0.45, 0.0), l.y*(1.0 + 0.25*l.x/len)*len*0.55/wid)) - len*0.55;
      e *= wid/(len*0.55);
      float body = smoothstep(0.003, -0.003, e);
      float grains = fbm(vec3(l/wid*3.2, k + uT*0.15)), speck = noise(vec3(l/wid*11.0, k*3.0));
      float round_ = sqrt(clamp(-e/wid, 0.0, 1.0));              // (how thick the body is here)
      float up = clamp(dot(d/(length(d) + 1e-5), vec2(0.25,0.97))*0.5 + 0.5, 0.0, 1.0);
      vec3 inner = mix(vec3(0.05,0.17,0.18), vec3(0.3,0.42,0.3), smoothstep(0.38, 0.72, grains));
      inner += vec3(0.42,0.36,0.17)*smoothstep(0.66, 0.86, grains) + (speck - 0.5)*0.14;
      inner *= 0.45 + 1.0*up*up + 0.25*(1.0 - round_);          // (lit from above, the thin edge lets light through)
      col = mix(col, inner, body*g*(0.42 + 0.48*round_));
      col += vec3(0.5,0.78,0.8)*(exp(-abs(e)/(wid*0.17 + 0.001))*(0.08 + 0.36*up*up) + exp(-max(e,0.0)/(wid*0.6))*0.05)*g;
      if (i < 4 && e > 0.0) {   // hairs
        float around = atan(l.y/wid, l.x/len);
        float hair = smoothstep(0.82, 1.0, sin(around*46.0 + sin(e/len*26.0 + uT*3.0 + k)*1.3 + noise(vec3(around*9.0, k, 0.0))*4.0));
        col += vec3(0.5,0.75,0.76)*hair*exp(-e/(wid*0.3))*0.26*g*(0.4 + up);
        if (i == 0) {           // and a tail that beats
          float x = l.x - len;
          if (x > 0.0 && x < len*1.3) for (int t=0; t<3; t++) {
            float ft = float(t) - 1.0;
            float y = sin(x/len*5.0 - uT*4.0 + ft*2.0)*wid*0.3*(x/len) + ft*x*0.35;
            col += vec3(0.5,0.75,0.76)*exp(-abs(l.y - y)/0.0013)*0.28*g*(1.0 - x/(len*1.3));
          }
        }
      }
    }
    // dark rock close before the eye
    rock(col, 0.1 + (fbm(vec3(Q.x*5.0, 11.0, 0.0)) - 0.45)*0.3 - 0.05*smoothstep(0.2, 0.9, v.x) + teeth*0.8, vec2(9.0), 0.0, 0.5);
    col *= 1.0 - 0.3*dot(vUv - 0.5, vUv - 0.5)*2.0;
    col = col/(1.0 + max(col - 0.8, 0.0)*0.6);
    gl_FragColor = vec4(col, uShow);
  }`;
const QUAD_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// one smooth curve through given points [time, value]; flat where it turns back
const curve = (points) => (x) => {
  const n = points.length;
  if (x <= points[0][0]) return points[0][1];
  if (x >= points[n - 1][0]) return points[n - 1][1];
  let i = 0;
  while (x > points[i + 1][0]) i++;
  const slope = (k) => (points[Math.min(n - 1, k + 1)][1] - points[Math.max(0, k - 1)][1]) / (points[Math.min(n - 1, k + 1)][0] - points[Math.max(0, k - 1)][0]);
  const secant = (points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]);
  const tame = (m) => (m * secant <= 0 ? 0 : Math.sign(m) * Math.min(Math.abs(m), 3 * Math.abs(secant)));
  const h = points[i + 1][0] - points[i][0], u = (x - points[i][0]) / h, u2 = u * u, u3 = u2 * u;
  return points[i][1] * (2 * u3 - 3 * u2 + 1) + h * tame(slope(i)) * (u3 - 2 * u2 + u) + points[i + 1][1] * (-2 * u3 + 3 * u2) + h * tame(slope(i + 1)) * (u3 - u2);
};
// how far off the eye is (1: the Earth fills most of the width)
const farAt = curve([[0, 1.05], [2.5, 1.55], [5.5, 1.45], [8.5, 2.15], [11, 2.15], [14.5, 0.9], [18.5, 0.86], [22, 1.0], [23.5, 1.02], [DIVE_IN + 0.6, 0.5], [DIVE_OUT - 0.8, 0.62], [36, 1.08], [45, 1.04], [60, 1.0]]);
const moltenAt = curve([[0, 0.42], [13, 0.42], [17, 0.34], [19.5, 0.1], [21.5, 0]]); // (of our own globe: the glowing one is that of the scene "Sonne")
const seaAt = curve([[12.6, 0], [15, 0.42], [19, 0.6], [23, 0.92], [26, 1]]);
const cloudAt = curve([[11, 0], [13.5, 0.82], [18, 0.82], [22, 0.55], [26, 0.45], [33, 0.5], [39, 0.75], [45, 0.8]]);
const stormAt = curve([[11.5, 0], [13.5, 1], [17.5, 0.9], [20, 0]]);

// sound, made here: a deep bed, the blow, rain and thunder, the surf, the hush under water, and a warm end
function makeSound() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ac = new AC();
  const master = ac.createGain();
  master.gain.value = 0.68;
  const even = ac.createDynamicsCompressor();
  even.threshold.value = -16;
  even.ratio.value = 4;
  master.connect(even).connect(ac.destination);
  const start = ac.currentTime + LEAD;
  const T = (at) => start + (at < HOLD ? at : at + MORE);
  { // (while the system clears: a deep, calm note that hands over to the story)
    const g = ac.createGain(), now = ac.currentTime;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.1, now + 2);
    g.gain.linearRampToValueAtTime(0, now + LEAD + 5);
    g.connect(master);
    for (const f of [55, 82.4, 110.3]) {
      const o = ac.createOscillator();
      o.frequency.value = f;
      o.connect(g);
      o.start(now);
      o.stop(now + LEAD + 5.2);
    }
  }
  const echo = ac.createBuffer(2, Math.floor(ac.sampleRate * 4), ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = echo.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.5;
  }
  const room = ac.createConvolver();
  room.buffer = echo;
  const wet = ac.createGain();
  wet.gain.value = 0.45;
  room.connect(wet).connect(master);
  const soft = ac.createGain();
  soft.connect(master);
  soft.connect(room);
  const swell = (points) => {
    const g = ac.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, start);
    for (const [at, level] of points) g.gain.linearRampToValueAtTime(level, T(at));
    g.connect(soft);
    return g;
  };
  const osc = (f, into, from, to, type = "sine", level = 1, apart = 0) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = apart;
    const g = ac.createGain();
    g.gain.value = level;
    o.connect(g).connect(into);
    o.start(T(from));
    o.stop(T(to) + 0.1);
    return o;
  };
  const chord = (notes, points, type = "sine") => {
    const g = swell(points);
    notes.forEach((f, i) => {
      for (const apart of [-5, 5]) osc(f, g, points[0][0], points[points.length - 1][0], type, 0.5 / (1 + i * 0.4), apart + i);
    });
  };
  const brown = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate);
  const white = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
  {
    const b = brown.getChannelData(0), w = white.getChannelData(0);
    for (let i = 0, last = 0; i < b.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      b[i] = last * 3.5;
    }
    for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
  }
  const noise = (buffer, kind, cut, into, from, to, q = 0.7) => {
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = kind;
    filter.frequency.value = cut;
    filter.Q.value = q;
    src.connect(filter).connect(into);
    src.start(T(from), Math.random() * 2);
    src.stop(T(to) + 0.1);
    return filter;
  };
  // a dull blow for every lump of rubble that strikes
  for (const [at, power] of STRIKES) {
    const g = ac.createGain(), when = T(at);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.75 * power, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, when + 1.3);
    g.connect(soft);
    noise(brown, "lowpass", 260, g, at, at + 1.3);
    const low = osc(52, g, at, at + 0.7, "sine", 0.6);
    low.frequency.setValueAtTime(70, when);
    low.frequency.exponentialRampToValueAtTime(32, when + 0.6);
  }
  const sway = (param, rate, depth, from, to) => {
    const o = ac.createOscillator();
    o.frequency.value = rate;
    const g = ac.createGain();
    g.gain.value = depth;
    o.connect(g).connect(param);
    o.start(T(from));
    o.stop(T(to) + 0.1);
  };
  const blow = (at, force, long) => {
    const g = swell([[at, 0], [at + 0.04, force]]);
    g.gain.exponentialRampToValueAtTime(0.001, T(at) + long);
    noise(brown, "lowpass", 150, g, at, at + long).frequency.exponentialRampToValueAtTime(48, T(at) + long);
    const o = osc(72, g, at, at + long);
    o.frequency.setValueAtTime(72, T(at));
    o.frequency.exponentialRampToValueAtTime(27, T(at) + long * 0.6);
  };
  chord([55, 82.4, 110], [[0, 0], [2, 0.09], [11, 0.07], [26, 0.06], [34, 0.05], [50, 0]]);
  // fire under the crust
  sway(noise(brown, "lowpass", 170, swell([[0, 0], [1, 0.4], [11, 0.3], [15, 0.08], [17, 0]]), 0, 17).frequency, 0.4, 60, 0, 17);
  // Theia: it comes, it strikes, the Moon gathers
  noise(brown, "lowpass", 90, swell([[2, 0], [HIT - 0.15, 0.85], [HIT, 0]]), 2, HIT).frequency.linearRampToValueAtTime(320, start + HIT);
  blow(HIT, 1.35, 4.4);
  blow(HIT + 0.7, 0.4, 2);
  chord([146.8, 220, 293.7], [[7, 0], [9.5, 0.09], [11.5, 0.05], [13, 0]]);
  MERGES.forEach((at, i) => blow(at, 0.22 + 0.06 * i, 1.3)); // (every small moon that falls in)
  // rain and thunder
  noise(white, "highpass", 2400, swell([[11.5, 0], [14, 0.055], [18, 0.05], [20.5, 0]]), 11.5, 20.5);
  noise(white, "bandpass", 900, swell([[12, 0], [14.5, 0.05], [18, 0.035], [20, 0]]), 12, 20);
  for (const [at, force] of [[13.6, 0.6], [15.4, 0.45], [17.1, 0.7]]) blow(at, force, 2.6);
  // surf
  const surf = swell([[18.5, 0], [21, 0.34], [24.5, 0.3], [DIVE_IN + 0.5, 0]]);
  sway(surf.gain, 0.33, 0.12, 18.5, DIVE_IN + 0.5);
  noise(brown, "lowpass", 620, surf, 18.5, DIVE_IN + 0.5);
  chord([130.8, 196, 261.6, 329.6], [[19, 0], [22, 0.08], [25, 0.05], [27, 0]], "triangle");
  // under water: muffled, with bubbles
  noise(brown, "lowpass", 230, swell([[DIVE_IN, 0], [DIVE_IN + 0.8, 0.5], [DIVE_OUT - 0.8, 0.45], [DIVE_OUT, 0]]), DIVE_IN, DIVE_OUT);
  chord([174.6, 261.6, 392], [[DIVE_IN, 0], [28, 0.08], [31, 0.06], [34, 0]]);
  for (let i = 0; i < 38; i++) {
    const at = DIVE_IN + 0.5 + Math.random() * (DIVE_OUT - DIVE_IN - 1);
    const g = swell([[at, 0], [at + 0.01, 0.02 + Math.random() * 0.035]]);
    g.gain.exponentialRampToValueAtTime(0.001, T(at) + 0.13);
    const f = 350 + Math.random() * 700;
    const o = osc(f, g, at, at + 0.14);
    o.frequency.setValueAtTime(f, T(at));
    o.frequency.exponentialRampToValueAtTime(f * 1.8, T(at) + 0.11);
  }
  // today: warm and quiet, a few high notes like lights going on
  chord([146.8, 220, 293.7, 370, 440], [[32.5, 0], [36, 0.1], [44, 0.08], [52, 0]]);
  [880, 1108.7, 1318.5, 1760, 1480, 1975.5].forEach((f, i) => {
    const at = 39.5 + i * 0.75;
    const g = swell([[at, 0], [at + 0.02, 0.028], [at + 0.7, 0.007], [at + 1.6, 0]]);
    osc(f, g, at, at + 1.6);
  });
  return { ac, master };
}

// the molten rock splashed out by the blow: an arm that winds round the Earth, then gathers where the Moon grows
const SPLASH_VERT = `
  uniform float uAge, uH;
  uniform vec3 uHit, uSide, uUp, uMoon;
  uniform mat3 uTilt;
  attribute vec4 aSeed;
  varying vec3 vC;
  void main(){
    float born = aSeed.x*aSeed.x*1.1, age = uAge - born;
    float out_ = smoothstep(0.0, 1.5 + aSeed.y, age);
    float r = 1.3 + 1.15*aSeed.y*aSeed.y + 0.12*sin(aSeed.w*31.0);
    float a = aSeed.x*3.6 + age*0.85/pow(r, 1.5) + (aSeed.w - 0.5)*0.35;
    vec3 ring = uTilt*vec3(cos(a)*r, (aSeed.z - 0.5)*0.12, sin(a)*r);
    vec3 spray = vec3(sin(aSeed.w*91.0), sin(aSeed.z*47.0), sin(aSeed.y*73.0));
    vec3 from = uHit*1.04 + spray*0.12;
    vec3 p = mix(from, ring, out_);
    p += normalize(uHit + spray*0.8 + uSide*0.5)*sin(out_*3.14159)*(0.35 + 0.9*aSeed.z*aSeed.z);
    if (length(p) < 1.08) p = normalize(p)*1.08;
    float go = smoothstep(2.8 + aSeed.z*3.8, 4.6 + aSeed.z*3.8, uAge);
    p = mix(p, uMoon + spray*0.13, go);
    vec4 mv = modelViewMatrix*vec4(p, 1.0);
    float heat = exp(-max(age,0.0)*0.42);
    vec3 col = mix(vec3(0.5,0.07,0.01), vec3(1.0,0.38,0.04), smoothstep(0.1,0.55,heat));
    col = mix(col, vec3(1.3,1.05,0.65), smoothstep(0.6,0.95,heat));
    vC = col*step(0.0, age)*(1.0 - smoothstep(0.75, 1.0, go))*(0.7 + 0.8*heat)*(0.2 + 0.6*fract(aSeed.w*13.7));
    float size = (0.011 + 0.05*aSeed.w*aSeed.w*aSeed.w)*(1.0 + 0.8*heat);
    float scale = length(modelMatrix[0].xyz);
    gl_PointSize = clamp(size*scale*uH*0.5*projectionMatrix[1][1]/max(-mv.z, 0.02), 1.0, 26.0);
    gl_Position = projectionMatrix*mv;
  }`;
const SPLASH_FRAG = `precision highp float; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5)*2.0; gl_FragColor = vec4(vC*pow(max(0.0, 1.0 - d), 1.3), 1.0); }`;
// the disk of glowing dust round the Earth: white-hot inside, red outside, in clumped arms that wind, eaten up by the Moon
const DISK_VERT = `
  uniform float uAge, uH, uOn, uEat;
  uniform vec3 uMoon;
  uniform mat3 uTilt;
  attribute vec4 aSeed;
  varying vec3 vC;
  void main(){
    float r = 1.22 + 1.35*pow(aSeed.x, 1.25);
    float arm = floor(aSeed.y*3.0)*2.0944;
    float a = arm + (fract(aSeed.y*3.0) - 0.5)*1.5 + 2.6*log(r) + uAge*0.95/pow(r, 1.5) + (aSeed.w - 0.5)*0.4;
    r += 0.07*sin(a*7.0 + aSeed.z*9.0 - uAge*1.3);
    vec3 p = uTilt*vec3(cos(a)*r, (aSeed.z - 0.5)*0.09*(0.4 + aSeed.w), sin(a)*r);
    // round the growing Moon the dust is drawn in and swept away
    vec3 d = uMoon - p;
    float pull = uEat*exp(-dot(d,d)*3.2);
    p += d*pull*0.6;
    vec4 mv = modelViewMatrix*vec4(p, 1.0);
    float hot = 1.0 - smoothstep(1.2, 2.3, r);
    vec3 col = mix(vec3(0.34,0.045,0.012), vec3(1.0,0.34,0.045), smoothstep(0.1,0.6,hot));
    col = mix(col, vec3(1.2,0.85,0.45), smoothstep(0.75,1.0,hot));
    float spark = 0.75 + 0.25*sin(uAge*5.0 + aSeed.w*60.0);
    float big = step(0.985, aSeed.w);
    float show = smoothstep(0.2 + aSeed.x*1.3, 1.6 + aSeed.x*1.3, uAge)*(1.0 - 0.9*pull);
    vC = col*spark*show*uOn*(0.34 - 0.3*big);
    float size = mix(0.009 + 0.026*aSeed.w*aSeed.w, 0.2, big);
    gl_PointSize = clamp(size*length(modelMatrix[0].xyz)*uH*0.5*projectionMatrix[1][1]/max(-mv.z, 0.02), 1.0, 60.0);
    gl_Position = projectionMatrix*mv;
  }`;
// the sheet of rock vapour and dust round the Earth: streaks that the inner, faster stuff draws into spirals; glowing within, dark without
const VAPOUR_VERT = `
  uniform mat3 uTilt;
  varying vec3 vP, vQ;
  void main(){ vP = position; vQ = uTilt*position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`;
const VAPOUR_FRAG = `
  precision highp float;
  varying vec3 vP, vQ;
  uniform float uAge, uOn, uEat;
  uniform vec3 uMoon;
  ${NOISE}
  void main(){
    float r = length(vP.xz);
    float a = atan(vP.z, vP.x) - uAge*0.95/pow(r, 1.5) - 2.4*log(r);
    vec3 round_ = vec3(cos(a), sin(a), 0.0);
    float clumps = fbm(round_*2.6 + vec3(0.0, 0.0, r*3.0)), threads = fbm(round_*6.0 + vec3(0.0, 0.0, r*11.0) + 5.0);
    float edge = smoothstep(1.12, 1.32, r)*smoothstep(2.85, 1.7, r + (clumps - 0.5)*1.3);
    float dens = edge*smoothstep(0.28, 0.75, clumps*0.6 + threads*0.55);
    // the growing Moon sweeps its way clear
    dens *= 1.0 - uEat*0.85*exp(-dot(vQ - uMoon, vQ - uMoon)*4.0);
    float show = smoothstep(0.15 + (r - 1.0)*0.7, 1.3 + (r - 1.0)*0.9, uAge)*clamp(uOn*1.5, 0.0, 1.0);
    float hot = smoothstep(2.1, 1.2, r)*(0.55 + 0.9*threads);
    vec3 col = mix(vec3(0.055, 0.022, 0.016), vec3(0.62, 0.13, 0.02), smoothstep(0.15, 0.7, hot));
    col = mix(col, vec3(1.15, 0.62, 0.22), smoothstep(0.75, 1.15, hot));
    float alpha = dens*show*0.82;
    gl_FragColor = vec4(col*alpha, alpha);
  }`;
// what flies up where a small moon strikes: a fan of glowing drops that rises fast, curves back and cools
const SPRAY_VERT = `
  uniform float uSince, uH, uR, uPower;
  uniform vec3 uC, uDir;
  attribute vec4 aSeed;
  varying vec3 vC;
  void main(){
    vec3 a = normalize(cross(uDir, vec3(0.3, 1.0, 0.2))), b = cross(uDir, a);
    float ang = aSeed.x*6.2832, wide = 0.25 + 1.1*aSeed.y;
    vec3 way = normalize(uDir*cos(wide) + (a*cos(ang) + b*sin(ang))*sin(wide));
    float age = max(uSince - aSeed.z*0.12, 0.0);
    float far = (0.35 + 1.5*aSeed.w*aSeed.w)*uPower*(1.0 - exp(-age*2.6));
    vec3 p = uC + uDir*uR*0.9 + way*far - uDir*0.12*age*age*uPower;
    vec4 mv = modelViewMatrix*vec4(p, 1.0);
    float heat = exp(-age*1.5);
    vec3 col = mix(vec3(0.45,0.05,0.01), vec3(1.0,0.4,0.05), smoothstep(0.1,0.5,heat));
    col = mix(col, vec3(1.4,1.15,0.75), smoothstep(0.6,0.95,heat));
    vC = col*step(0.001, age)*(1.0 - smoothstep(0.9, 1.6 + aSeed.y*0.5, age));
    float size = 0.012 + 0.04*aSeed.z*aSeed.z*aSeed.z;
    gl_PointSize = clamp(size*(1.0 + heat)*length(modelMatrix[0].xyz)*uH*0.5*projectionMatrix[1][1]/max(-mv.z, 0.02), 1.0, 22.0);
    gl_Position = projectionMatrix*mv;
  }`;
// the scar a lump leaves in the young ground: a ragged pool of melt, cracks and thrown-out streaks, charred about, cooling slowly
const SCAR_VERT = `varying vec3 vN; void main(){ vN = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`;
const SCAR_FRAG = `
  precision highp float;
  varying vec3 vN;
  uniform vec3 uDir, uAlong;
  uniform float uSince, uPower, uSeed, uShow, uFlat;
  ${NOISE}
  void main(){
    vec3 away = vN - uDir*dot(vN, uDir);
    float down = dot(away, uAlong);
    away -= uAlong*down*uFlat*(down > 0.0 ? 0.66 : 0.3);
    float ang = dot(vN, uDir) > 0.0 ? asin(min(length(away), 1.0)) : 3.14;
    float wide = (0.13 + 0.15*uPower)*(0.45 + 0.55*(1.0 - exp(-uSince*7.0)));
    if (ang > wide*3.2) discard;
    vec3 q = vN*7.0 + uSeed;
    float rough = fbm(q) - 0.47, fine = fbm(vN*23.0 - uSeed);
    float d = ang/wide + rough*2.3 + (fine - 0.47)*0.9;   // (no edge is round)
    // streaks of thrown melt: they run outwards, each its own length
    vec3 a = normalize(cross(uDir, vec3(0.3, 1.0, 0.2))), b = cross(uDir, a), off = vN - uDir*dot(vN, uDir);
    float round_ = atan(dot(off, b), dot(off, a));
    float ray = pow(noise(vec3(cos(round_)*6.0, sin(round_)*6.0, uSeed + ang*3.0)), 4.0)*smoothstep(3.0, 0.7, ang/wide)*smoothstep(0.35, 0.7, fine);
    float pool = smoothstep(1.0, 0.25, d);
    float crack = pow(1.0 - abs(noise(vN*15.0 + uSeed)*2.0 - 1.0), 9.0)*smoothstep(2.0, 0.5, d);
    float heat = exp(-uSince*0.75);
    float crust = smoothstep(0.42, 0.62, fbm(vN*16.0 + uSeed*3.0 + uSince*0.05))*(1.0 - heat); // (a dark skin grows over the melt)
    vec3 melt = mix(vec3(0.7, 0.09, 0.008), vec3(1.0, 0.45, 0.06), smoothstep(0.15, 0.7, heat*pool + fine - 0.4));
    melt = mix(melt, vec3(1.35, 1.1, 0.65), smoothstep(0.55, 0.95, heat)*smoothstep(0.7, 0.05, d));
    vec3 glow = melt*(pool*(1.0 - 0.8*crust) + crack*0.8 + ray*2.2*heat)*(0.35 + 0.9*heat);
    float dark = max(pool*0.75, smoothstep(2.3, 0.8, d)*0.55)*smoothstep(0.0, 0.15, uSince);
    gl_FragColor = vec4(glow*uShow, dark*uShow);
  }`;
// the fiery trail of a lump that is falling
const TRAIL_VERT = `
  uniform float uGo, uH, uPower, uLen;
  uniform vec3 uFrom, uTo;
  attribute vec4 aSeed;
  varying vec3 vC;
  void main(){
    float back = aSeed.x*aSeed.x, g = pow(max(uGo, 0.0), 1.7) - back*uLen;
    vec3 jitter = vec3(sin(aSeed.y*91.0), sin(aSeed.z*47.0), sin(aSeed.w*73.0));
    vec3 p = mix(uFrom, uTo, clamp(g, 0.0, 1.0)) + jitter*(0.004 + 0.05*back)*uPower;
    vec3 col = mix(vec3(1.5,1.25,0.85), vec3(1.0,0.4,0.05), smoothstep(0.0,0.3,back));
    col = mix(col, vec3(0.4,0.05,0.01), smoothstep(0.3,0.9,back));
    vC = col*step(0.001, uGo)*step(-0.02, g)*step(g, 1.0)*(1.0 - back*0.7);
    vec4 mv = modelViewMatrix*vec4(p, 1.0);
    float size = (0.012 + 0.04*aSeed.w*aSeed.w)*(1.2 - back*0.8)*(0.5 + uPower*0.7);
    gl_PointSize = clamp(size*length(modelMatrix[0].xyz)*uH*0.5*projectionMatrix[1][1]/max(-mv.z, 0.02), 1.0, 30.0);
    gl_Position = projectionMatrix*mv;
  }`;
const GLOW_VERT = `uniform float uSize; varying vec2 vUv; void main(){ vUv = uv - 0.5; vec4 mv = modelViewMatrix*vec4(0.0,0.0,0.0,1.0); mv.xy += position.xy*uSize*length(modelMatrix[0].xyz); gl_Position = projectionMatrix*mv; }`;
const GLOW_FRAG = `precision highp float; uniform float uShow; uniform vec3 uCol; varying vec2 vUv; void main(){ float r = length(vUv)*2.0; gl_FragColor = vec4(uCol*(exp(-r*r*7.0) + 0.35*pow(max(0.0, 1.0 - r), 2.0))*uShow, 1.0); }`;

// The story, laid into the world of the scene "Sonne": everything of it hangs in one frame at the Earth's place, a globe's radius being 1
function makeStory({ renderer, phone, lang, sky, root }) {
  const tx = TEXT[lang] ?? TEXT.en;
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  let seed = 23;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let ended = false;

  const blank = keep(new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1));
  blank.needsUpdate = true;
  const loader = new THREE.TextureLoader();
  const picture = (path, uniform) => {
    uniform.value = blank;
    loader.load(path, (tex) => {
      if (ended) return tex.dispose();
      tex.wrapS = THREE.RepeatWrapping;
      tex.anisotropy = 4;
      uniform.value = keep(tex);
      renderer.initTexture(tex); // (handed to the graphics card now, not in the middle of the scene)
    });
    return uniform;
  };
  const maps = { uDay: picture("textures/earth_day_4k.jpg", {}), uNight: picture("textures/earth_lights_4k.jpg", {}), uSky: picture("textures/earth_clouds.webp", {}) };
  const moonMap = picture("textures/moon.webp", {});

  const frame = new THREE.Group();
  frame.visible = false;
  sky.add(frame);
  const sunDir = new THREE.Vector3(1, 0, 0);
  const uL = { value: sunDir };
  // the clouds are drawn once, onto a picture of the whole globe
  const cloudMap = keep(new THREE.WebGLRenderTarget(phone ? 1024 : 2048, phone ? 512 : 1024, { depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }));
  {
    const sheet = new THREE.Scene();
    sheet.add(new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), keep(new THREE.ShaderMaterial({ defines: { OCT: 6 }, vertexShader: QUAD_VERT, fragmentShader: BAKE_FRAG }))));
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(cloudMap);
    renderer.render(sheet, new THREE.Camera());
    renderer.setRenderTarget(before);
  }
  const globe = (values) => ({ uT: { value: 0 }, uMolten: { value: 1 }, uSea: { value: 0 }, uMap: { value: 0 }, uGreen: { value: 0 }, uCloud: { value: 0 }, uStorm: { value: 0 }, uLights: { value: 0 }, uSeed: { value: 0 }, uHot: { value: 0 }, uWave: { value: 0 }, uAlpha: { value: 1 }, uC: { value: cloudMap.texture }, uHit: { value: new THREE.Vector3(0, 1, 0) }, uL, ...maps, ...values });
  const globeMat = (uniforms, octaves, extra) => keep(new THREE.ShaderMaterial({ defines: { OCT: octaves }, vertexShader: GLOBE_VERT, fragmentShader: GLOBE_FRAG, uniforms, ...extra }));
  const ball = keep(new THREE.SphereGeometry(1, phone ? 96 : 144, phone ? 64 : 96));

  const earthU = globe();
  const earth = new THREE.Mesh(ball, globeMat(earthU, phone ? 4 : 5, { transparent: true }));
  earth.renderOrder = 3;
  frame.add(earth);
  const haloU = { uMolten: earthU.uMolten, uShow: { value: 0 }, uL };
  const halo = new THREE.Mesh(ball, keep(new THREE.ShaderMaterial({ vertexShader: GLOBE_VERT, fragmentShader: HALO_FRAG, uniforms: haloU, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  halo.scale.setScalar(1.1);
  halo.renderOrder = 4;
  frame.add(halo);
  const sky_ = { uT: { value: 0 }, uCover: { value: 0 }, uShow: { value: 0 }, uStorm: { value: 0 }, uGlow: { value: 0 }, uL, uC: { value: cloudMap.texture } };
  const shell = (fragmentShader, uniforms, size, order, extra) => {
    const m = new THREE.Mesh(ball, keep(new THREE.ShaderMaterial({ defines: { OCT: 3 }, vertexShader: SHELL_VERT, fragmentShader, uniforms, transparent: true, depthWrite: false, ...extra })));
    m.scale.setScalar(size);
    m.renderOrder = order;
    m.visible = false;
    frame.add(m);
    return m;
  };
  const clouds = shell(CLOUD_FRAG, { ...sky_, uHigh: { value: 0 } }, 1.022, 4);
  const veils = shell(CLOUD_FRAG, { ...sky_, uHigh: { value: 1 } }, 1.05, 6);
  const showerU = { uT: sky_.uT, uCover: sky_.uCover, uShow: { value: 0 }, uL, uC: sky_.uC };
  const shower = shell(SHOWER_FRAG, showerU, 1.036, 5, { blending: THREE.AdditiveBlending });

  // the glowing Earth and the body that strikes it are those of the scene "Sonne" (collision.js), with their own rock and lava
  let young = null, body = null;

  const moonLight = new THREE.Vector3(1, 0, 0);
  const moonU = { uForm: { value: 1 }, uHot: { value: 0 }, uAlpha: { value: 0 }, uL: { value: moonLight }, uMoon: moonMap };
  const moon = new THREE.Mesh(ball, keep(new THREE.ShaderMaterial({ defines: { OCT: 4 }, vertexShader: GLOBE_VERT, fragmentShader: MOON_FRAG, uniforms: moonU, transparent: true })));
  moon.renderOrder = 3;
  let core = null, pieces = [];
  frame.add(moon);
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const quadGeo = keep(new THREE.PlaneGeometry(1, 1));
  const glowAt = (size, color) => {
    const u = { uSize: { value: size }, uShow: { value: 0 }, uCol: { value: new THREE.Color(color) } };
    const m = new THREE.Mesh(quadGeo, keep(new THREE.ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: u, ...add })));
    m.frustumCulled = false;
    m.renderOrder = 8;
    frame.add(m);
    return { mesh: m, u };
  };
  const moonGlow = glowAt(1.7, 0xff7a22), blowGlow = glowAt(5.5, 0xffc27a);

  // the splash of molten rock
  const splashU = { uAge: { value: -1 }, uH: { value: 800 }, uHit: { value: new THREE.Vector3() }, uSide: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uMoon: { value: new THREE.Vector3() }, uTilt: { value: new THREE.Matrix3() } };
  let splash = null;
  {
    const n = phone ? 3200 : 5600, s = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) s[i] = rnd();
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(s, 4));
    splash = new THREE.Points(g, keep(new THREE.ShaderMaterial({ vertexShader: SPLASH_VERT, fragmentShader: SPLASH_FRAG, uniforms: splashU, ...add })));
    splash.frustumCulled = false;
    splash.renderOrder = 7;
    frame.add(splash);
  }

  // the dust disk, and a fan of drops for every small moon that strikes
  const seeds = (n) => {
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(Float32Array.from({ length: n * 4 }, () => rnd()), 4));
    return g;
  };
  const dots = (g, vertexShader, uniforms) => {
    const m = new THREE.Points(g, keep(new THREE.ShaderMaterial({ vertexShader, fragmentShader: SPLASH_FRAG, uniforms, ...add })));
    m.frustumCulled = false;
    m.renderOrder = 7;
    frame.add(m);
    return m;
  };
  const diskU = { uTilt: splashU.uTilt, uAge: { value: 0 }, uH: splashU.uH, uOn: { value: 0 }, uEat: { value: 0 }, uMoon: { value: new THREE.Vector3() } };
  const disk = dots(seeds(phone ? 2600 : 5200), DISK_VERT, diskU);
  const vapourGeo = keep(new THREE.RingGeometry(1.1, 3.1, phone ? 128 : 200, 12));
  vapourGeo.rotateX(-Math.PI / 2);
  const vapour = new THREE.Mesh(vapourGeo, keep(new THREE.ShaderMaterial({ defines: { OCT: 4 }, vertexShader: VAPOUR_VERT, fragmentShader: VAPOUR_FRAG, uniforms: diskU, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })));
  vapour.renderOrder = 6;
  vapour.visible = false;
  frame.add(vapour);
  const sprayGeo = seeds(phone ? 260 : 440);
  const sprays = MERGES.map((m, i) => {
    const u = { uSince: { value: 0 }, uH: splashU.uH, uR: { value: 0.2 }, uPower: { value: 0.55 + 0.09 * i }, uC: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3() } };
    return { points: dots(sprayGeo, SPRAY_VERT, u), u };
  });

  // the early bombardment: for each lump its trail, its burning head, the flash and what flies up
  const trailGeo = seeds(phone ? 220 : 380);
  // (the flash lies over the ground: cut off by the globe it would look like a ring)
  const unhidden = (g) => ((g.mesh.material.depthTest = false), g);
  const strikes = STRIKES.map(([at, power], n) => {
    const tu = { uGo: { value: 0 }, uLen: { value: 0.3 }, uH: splashU.uH, uPower: { value: power }, uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() } };
    const su = { uSince: { value: 0 }, uH: splashU.uH, uR: { value: 1.15 }, uPower: { value: 0.45 * power }, uC: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3() } };
    const cu = { uAlong: { value: new THREE.Vector3(1, 0, 0) }, uFlat: { value: 0 }, uDir: { value: new THREE.Vector3(0, 1, 0) }, uSince: { value: 0 }, uPower: { value: power }, uSeed: { value: at * 7.3 + 30 }, uShow: { value: 0 } };
    const scar = new THREE.Mesh(ball, keep(new THREE.ShaderMaterial({ defines: { OCT: 4 }, vertexShader: SCAR_VERT, fragmentShader: SCAR_FRAG, uniforms: cu, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })));
    scar.scale.setScalar(1.006);
    scar.renderOrder = 5;
    frame.add(scar);
    return { at, power, fall: STRIKES[n][6] * LONGER, dir: null, scar: { mesh: scar, u: cu }, trail: { points: dots(trailGeo, TRAIL_VERT, tu), u: tu }, spray: { points: dots(sprayGeo, SPRAY_VERT, su), u: su }, head: glowAt(0.24 * power, 0xffcf8a), flash: unhidden(glowAt(0.95 * power, 0xffcf90)) };
  });

  // smoke of the fire mountains
  const plumeU = { uT: { value: 0 }, uH: splashU.uH, uShow: { value: 0 }, uSite: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }, uWind: { value: new THREE.Vector3() }, uL };
  const plume = new THREE.Points(seeds(phone ? 270 : 420), keep(new THREE.ShaderMaterial({ defines: { OCT: 3 }, vertexShader: PLUME_VERT, fragmentShader: PLUME_FRAG, uniforms: plumeU, transparent: true, depthWrite: false })));
  plume.frustumCulled = false;
  plume.renderOrder = 6;
  plume.visible = false;
  frame.add(plume);
  let sited = false;

  // the rocks thrown out with it
  const COUNT = phone ? 1200 : 2200; // (many and small: great chunks looked like pebbles on a string)
  const rockGeo = keep(new THREE.IcosahedronGeometry(1, 0));
  {
    const p = rockGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.45 * Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 + x * 2.2);
      p.setXYZ(i, x * k, y * k * 0.8, z * k);
    }
    rockGeo.computeVertexNormals();
  }
  const rockMat = keep(new THREE.MeshLambertMaterial({ color: 0x4c3a32, emissive: 0x2a0b03, flatShading: true }));
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, COUNT);
  const lumpMat = keep(new THREE.MeshLambertMaterial({ color: 0x5a463c, emissive: 0x6a2406, flatShading: true }));
  strikes.forEach((x, i) => {
    x.lump = new THREE.Mesh(rockGeo, lumpMat);
    x.lump.visible = false;
    x.size = new THREE.Vector3(1, 0.65 + 0.35 * ((i * 0.37) % 1), 0.7 + 0.5 * ((i * 0.61) % 1)).multiplyScalar(0.085 * x.power);
    frame.add(x.lump);
  });
  rocks.frustumCulled = false;
  frame.add(rocks);
  const bits = Array.from({ length: COUNT }, () => ({ a: rnd() * 6.2832, r: 1.35 + rnd() ** 1.4 * 1.25, high: (rnd() - 0.5) * 0.22, size: 0.0025 + rnd() ** 6 * 0.022, spin: rnd() * 6, lag: rnd() * 0.5, join: 8.0 + rnd() * 3.4 }));

  const burst = makeBurst(phone ? { fire: 70, smoke: 1, sparks: 0, long: 5 } : { fire: 110, smoke: 1, sparks: 0, long: 5 }, 29); // (smoke does not billow in empty space)
  sky.add(burst.points);
  trash.push(burst);

  // under water
  const seaU = { uT: { value: 0 }, uD: { value: 0 }, uShow: { value: 0 }, uAspect: { value: 1 } };
  const under = new THREE.Scene();
  const quad = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), keep(new THREE.ShaderMaterial({ defines: { OCT: 3 }, vertexShader: QUAD_VERT, fragmentShader: SEA_FRAG, uniforms: seaU, transparent: true, depthTest: false, depthWrite: false })));
  quad.frustumCulled = false;
  under.add(quad);
  const oceanU = { uT: seaU.uT, uD: { value: 0 }, uDip: { value: 0 }, uShow: { value: 0 }, uAspect: seaU.uAspect };
  const ocean = new THREE.Scene();
  const sheet = new THREE.Mesh(quad.geometry, keep(new THREE.ShaderMaterial({ defines: { OCT: 4 }, vertexShader: QUAD_VERT, fragmentShader: OCEAN_FRAG, uniforms: oceanU, transparent: true, depthTest: false, depthWrite: false })));
  sheet.frustumCulled = false;
  ocean.add(sheet);
  const flat = new THREE.Camera();

  // the flash of the blow, over everything
  const flash = document.createElement("div");
  flash.style.cssText = "position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 60% 36%,#fff 0,#ffd9a0 22%,#ff7a20 55%,rgba(120,30,0,.6) 100%)";
  root.querySelector("canvas").after(flash);

  const dummy = new THREE.Object3D(), seenFrom = new THREE.Vector3(), rightW = new THREE.Vector3(1, 0, 0);
  const hitSide = new THREE.Vector3(), spun = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  const Y = new THREE.Vector3(0, 1, 0);
  const hitDir = new THREE.Vector3(0.48, 0.68, 0.55).normalize(); // (where Theia strikes: upper right, towards us)
  const aside = new THREE.Vector3().crossVectors(hitDir, Y).normalize();
  const hitAt = new THREE.Vector3(), from = new THREE.Vector3(), side = new THREE.Vector3(), moonAt = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), axisW = new THREE.Vector3();
  const back = new THREE.Quaternion();
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.05, 0, -0.42)); // (the ring of rubble, seen open)
  splashU.uHit.value.copy(hitDir);
  splashU.uSide.value.copy(aside);
  splashU.uTilt.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(tilt));
  renderer.compile(under, flat);

  const centre = new THREE.Vector3(), off = new THREE.Vector3(), off0 = new THREE.Vector3();
  let yawBase = 0, R = 0.135;

  return {
    words: tx.words,
    texts: tx,
    borrow(hero) {
      ({ young, small: body } = hero);
      core = hero.lend(); // (the growing Moon and its pieces are of the same glowing rock)
      pieces = MERGES.map(() => hero.lend());
      // (no air round a lump of rubble: the fine bright rim made marbles of them; and each is a broken shape of its own)
      for (const w of [core, ...pieces]) for (const x of w.mesh.children) x.visible = false;
      pieces.forEach((w, i) => {
        const g = keep(w.mesh.geometry.clone()), at = g.attributes.position, v = new THREE.Vector3();
        for (let k = 0; k < at.count; k++) {
          v.fromBufferAttribute(at, k).normalize();
          const lump = Math.sin(v.x * 2.7 + i * 1.9) * Math.sin(v.y * 3.3 + i * 4.1) * Math.sin(v.z * 2.9 + i * 2.3), rough = Math.sin(v.x * 7.1 + v.y * 5.3 + i) * Math.sin(v.z * 6.7 - v.x * 4.9 + i * 3);
          const pit = Math.max(0, Math.sin(v.y * 5.9 + v.z * 3.1 + i * 5) * Math.sin(v.x * 5.1 - v.z * 4.3 + i));
          v.multiplyScalar(1 + 0.34 * lump + 0.1 * rough - 0.16 * pit * pit);
          at.setXYZ(k, v.x, v.y, v.z);
        }
        g.computeBoundingSphere();
        w.mesh.geometry = g;
      });
    },
    END: END_AT + LEAD + MORE,
    sound: makeSound,
    // e: seconds since the scene began. The camera of the Sun's last picture (eye, at, up) is taken and led on to our planet
    aim(e, eye, at, up, earthAt, globeR, look) {
      const s = told(e - LEAD);
      R = globeR;
      centre.copy(earthAt);
      sunDir.copy(earthAt).negate().normalize(); // (the Sun stands at the middle of the whole)
      const aspect = innerWidth / innerHeight, half = Math.tan(THREE.MathUtils.degToRad(20));
      const fit = 1 / (half * Math.min(aspect * 0.74, 0.5));
      off0.copy(eye).sub(at);
      const d0 = off0.length(), yaw0 = Math.atan2(off0.x, off0.z), pitch0 = Math.asin(off0.y / d0);
      const sunYaw = Math.atan2(sunDir.x, sunDir.z);
      const delta0 = Math.atan2(Math.sin(yaw0 - sunYaw), Math.cos(yaw0 - sunYaw)), sign = delta0 < 0 ? -1 : 1;
      const w = smooth(e, 3.2, 8.5); // (first we stay with the Sun, to see it turn from red to the yellow one we know)
      // (the eye goes round one way only: to have the light from the side, and at the end the night before it)
      const delta = THREE.MathUtils.lerp(delta0, sign * 0.95, smooth(e, 3.6, 11)) + sign * (0.008 * Math.max(0, s) + 1.55 * smooth(s, 36, 45)); // (far enough round that the Sun, now at its true place on the map's scale, is in the picture)
      yawBase = sunYaw + delta;
      const yaw = yawBase + look.yaw;
      const myPitch = 0.1 + 0.06 * smooth(s, 6, 12) + 0.3 * smooth(s, 35, 44);
      const pitch = THREE.MathUtils.clamp(THREE.MathUtils.lerp(pitch0, myPitch, w) + look.pitch, -1.3, 1.3);
      const dist = Math.exp(THREE.MathUtils.lerp(Math.log(d0), Math.log(R * fit * farAt(s)), w));
      at.lerp(earthAt, w);
      const nearer = 1 - 0.14 * smooth(s, 38.5, 45.5); // (at the last we come slowly nearer, to the word)
      eye.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist * nearer).add(at);
      up.lerp(Y, w).normalize();
      seenFrom.copy(eye);
      rightW.copy(at).sub(eye).cross(up).normalize();
      for (const [at_, power] of STRIKES) {
        const since = e - LEAD - at_;
        if (since > 0 && since < 0.7) eye.addScaledVector(up, Math.sin(since * 38) * Math.exp(-since * 6) * dist * 0.012 * power);
      }
      const age = s - HIT;
      if (age > 0 && age < 1.8) {
        const k = Math.exp(-age * 2.4) * dist * 0.03;
        eye.addScaledVector(up, Math.sin(age * 33) * k);
        eye.x += Math.sin(age * 47) * k * 0.7;
      }
    },
    update(e) {
      const t = told(e - LEAD), s = Math.max(0, t), age = t - HIT;
      frame.visible = true;
      frame.position.copy(centre);
      frame.scale.setScalar(R * 1.012);
      frame.rotation.y = yawBase;
      frame.updateMatrixWorld();

      earthU.uAlpha.value = smooth(t, 11.8, 14.4); // (only when the lava has gone does it take the place of the young globe)
      earth.visible = earthU.uAlpha.value > 0.001;
      earthU.uT.value = e;
      earthU.uMolten.value = moltenAt(s);
      earthU.uSea.value = seaAt(s);
      earthU.uCloud.value = cloudAt(s);
      earthU.uStorm.value = stormAt(s);
      earthU.uMap.value = smooth(t, 33.4, 39.6);
      earthU.uGreen.value = smooth(t, 36.5, 41.5);
      earthU.uLights.value = smooth(t, 39.0, 44.6);
      earth.rotation.y = 3.21 + t * 0.027; // (so that at the end Europe lies before us, in the evening)
      earthU.uHot.value = age > 0 ? smooth(age, 0, 0.25) * Math.exp(-Math.max(0, age - 0.5) * 0.45) : 0;
      earthU.uWave.value = age > 0 && age < 5 ? age : 0;
      earthU.uHit.value.copy(hitDir).applyQuaternion(back.copy(earth.quaternion).invert());
      haloU.uShow.value = earthU.uAlpha.value;
      // the weather of the young world
      sky_.uT.value = e;
      sky_.uCover.value = cloudAt(s);
      sky_.uStorm.value = stormAt(s);
      sky_.uGlow.value = moltenAt(s);
      sky_.uShow.value = smooth(t, 11.4, 13.4) * (1 - smooth(t, 33.0, 34.2));
      const under = t > DIVE_IN + 1 && t < DIVE_OUT - 1;
      clouds.visible = veils.visible = sky_.uShow.value > 0.001 && !under;

      // the wound and the ring of the blow on the glowing Earth; our cooled globe takes its place only when the lava has gone
      const hot = earthU.uHot.value;
      young.u.uHit.value.copy(hitDir).applyQuaternion(frame.quaternion);
      young.u.uWound.value = 0.45 * hot; // (so that its rock is still seen)
      young.u.uWave.value = earthU.uWave.value;
      young.u.uCool.value = 0.6 + 0.4 * smooth(t, 9, 13);
      young.mesh.visible = earthU.uAlpha.value < 0.999;
      // lesser rubble rains down first
      strikes.forEach((x, i) => {
        const since = t - x.at, coming = since > -x.fall && since < 0;
        x.trail.points.visible = since > -x.fall && since < 0.4;
        x.head.mesh.visible = x.lump.visible = coming;
        x.flash.mesh.visible = since >= 0 && since < 1.6;
        x.spray.points.visible = since > 0 && since < 2.2;
        x.scar.mesh.visible = since >= 0 && age < 0.3; // (Theia melts everything anew)
        x.scar.u.uSince.value = Math.max(0, since);
        x.scar.u.uShow.value = 1 - smooth(age, 0, 0.3);
        if (since <= -x.fall || !(since <= 2.4 || x.dir === null || x.scar.mesh.visible)) return;
        if (!x.dir) {
          const [, , right_, up_, near, comes] = STRIKES[i];
          const eyeAt = frame.worldToLocal(seenFrom.clone()).normalize();
          const right = rightW.clone().applyQuaternion(frame.quaternion.clone().invert()).normalize();
          const upAt = new THREE.Vector3().crossVectors(eyeAt, right).normalize();
          const seen = (a, b, c) => new THREE.Vector3().addScaledVector(right, a).addScaledVector(upAt, b).addScaledVector(eyeAt, c);
          x.dir = seen(right_, up_, near).normalize();
          const way = seen(...comes).multiplyScalar(AFAR);
          x.trail.u.uLen.value = Math.min(0.6, 1.3 / way.length()); // (a tail of the same length, however long the way)
          x.trail.u.uTo.value.copy(x.dir).multiplyScalar(1.03);
          x.trail.u.uFrom.value.copy(x.trail.u.uTo.value).add(way);
          // (the flatter it comes in, the longer its scar and the more the rubble flies on ahead)
          const flat = 1 - Math.abs(way.clone().normalize().dot(x.dir));
          const along = way.clone().addScaledVector(x.dir, -way.dot(x.dir)).negate().normalize();
          x.scar.u.uDir.value.copy(x.dir);
          x.scar.u.uAlong.value.copy(along);
          x.scar.u.uFlat.value = flat;
          x.spray.u.uDir.value.copy(x.dir).addScaledVector(along, flat * 1.1).normalize();
          x.spray.u.uC.value.copy(x.trail.u.uTo.value).addScaledVector(x.spray.u.uDir.value, -x.spray.u.uR.value * 0.9);
        }
        const go = 1 + since / x.fall, on = Math.max(0, Math.min(1, go));
        x.trail.u.uGo.value = go;
        x.lump.position.lerpVectors(x.trail.u.uFrom.value, x.trail.u.uTo.value, on ** 1.7);
        x.lump.scale.copy(x.size).multiplyScalar(smooth(go, 0, 0.1));
        x.lump.rotation.set(e * 3.1 + i, e * 2.3 * (i % 2 ? 1 : -1), i * 1.7);
        x.head.mesh.position.copy(x.lump.position);
        x.head.u.uShow.value = smooth(go, 0, 0.15) * (0.45 + 0.45 * smooth(go, 0.6, 1)); // (from afar a small glowing point)
        x.flash.mesh.position.copy(x.dir).multiplyScalar(1.08);
        x.flash.u.uShow.value = since >= 0 ? 1.5 * Math.exp(-since * 7) * smooth(since, 0, 0.05) : 0;
        x.spray.u.uSince.value = Math.max(0, since);
      });

      // Theia: the body that struck Jupiter, seen from far off, on a bent path, ever faster, and into the Earth
      body.mesh.visible = age < 0.9 && e > 1.5;
      if (body.mesh.visible) {
        const come = Math.min(1, Math.max(0, (t + 3.5) / (HIT + 3.5)));
        const gap = age < 0 ? 1.38 + 3.4 * (1 - come ** 2) : 1.38 - 1.12 * (1 - Math.exp(-age * 3.2));
        from.copy(hitDir).addScaledVector(aside, -0.55 * (1 - come) ** 1.5).normalize();
        frame.localToWorld(body.mesh.position.copy(from).multiplyScalar(gap));
        body.mesh.scale.setScalar(R * 0.38 * smooth(e, 1.5, 3) * (1 - 0.6 * smooth(age, 0.25, 0.9))); // (smaller than Mars would be, so that the Earth stays the great one; it goes under)
        body.mesh.rotation.set(0.6 + e * 0.2, 4 + e * 0.3, 0.3);
        body.u.uTime.value = e;
        body.u.uShow.value = 1;
        body.u.uCool.value = 0;
        body.u.uRim.value = 0;
        body.u.uWound.value = 0.8 * smooth(t, HIT - 1.2, HIT); // (torn and heated by the pull before it strikes)
        body.u.uHit.value.copy(hitDir).applyQuaternion(frame.quaternion).negate();
      }
      hitAt.copy(hitDir).multiplyScalar(1.06);
      frame.localToWorld(q.copy(hitAt));
      axisW.copy(hitDir).applyQuaternion(frame.quaternion);
      burst.update(age < 7 ? age : -1, q, 0.66 * R, axisW, renderer.domElement.height);
      blowGlow.mesh.position.copy(hitAt);
      blowGlow.u.uShow.value = age > 0 ? 1.5 * Math.exp(-age * 1.5) * smooth(age, 0, 0.08) : 0.5 * smooth(t, HIT - 1, HIT);
      flash.style.opacity = age > 0 && age < 2 ? 0.95 * Math.exp(-age * 4.5) * smooth(age, 0, 0.05) : 0;

      // the Moon: a ring of glowing rubble, small moons that grow in it and fall into one another, and at last the grey Moon
      const aspect = innerWidth / innerHeight;
      moonAt.set(aspect > 1 ? -1.75 : -0.8, aspect > 1 ? 1.0 : 1.52, -0.35).applyAxisAngle(Y, Math.max(-0.3, (t - 9) * 0.004));
      const turn = 1.95 + 0.27 * (t - 7.5), leave = smooth(t, 12.5, 16);
      const inRing = (angle, r, out) => out.set(Math.cos(angle) * r, 0, Math.sin(angle) * r).applyQuaternion(tilt);
      let volume = SEED_MOON ** 3, knock = 0;
      MERGES.forEach((m, i) => {
        volume += PIECES[i] ** 3 * smooth(t, m - 0.08, m + 0.3);
        if (t > m) knock += Math.exp(-(t - m) * 5) * smooth(t, m, m + 0.05);
      });
      const size = Math.cbrt(volume) * smooth(t, 7.2, 8.2);
      // where each small moon is on its way, and from which side it strikes
      const pieceAt = (i, at, out) => {
        const near = smooth(at, MERGES[i] - 2.1, MERGES[i]);
        const gap = [1.0, -1.15, 1.8, -0.75, 2.5, -1.9][i] * (1 - near * near);
        return inRing(1.95 + 0.27 * (at - 7.5) + gap, 1.75 + [0.4, -0.3, 0.2, -0.4, 0.45, -0.15][i] * (1 - near), out);
      };
      const sideOf = (i, out) => {
        const at = MERGES[i] - 0.45;
        return pieceAt(i, at, out).sub(inRing(1.95 + 0.27 * (at - 7.5), 1.75, hitSide)).normalize();
      };
      inRing(turn, 1.75, p).lerp(q.copy(moonAt).multiplyScalar(1 + 0.12 * smooth(t, 12, 40)), leave);
      const grey = smooth(t, 13, 16.5), away = t > DIVE_IN + 1 && t < DIVE_OUT - 1;
      const swell = 1 + 0.12 * knock; // (it shudders at every blow)
      moon.visible = grey > 0.001 && !away;
      // at the end the whole Moon stands in the picture, up on the left, lit from the side of the Sun
      const last = smooth(t, 36.5, 43);
      moonLight.copy(sunDir);
      if (last > 0) {
        const eyeAt = frame.worldToLocal(q.copy(seenFrom)).normalize();
        const right = side.copy(rightW).applyQuaternion(back.copy(frame.quaternion).invert()).normalize();
        const upAt = axisW.crossVectors(eyeAt, right).normalize();
        const tall = aspect < 1;
        const spot = from.set(0, 0, 0).addScaledVector(right, tall ? -0.56 : -1.7).addScaledVector(upAt, tall ? 1.37 : 0.82);
        p.lerp(spot, last);
        moonLight.lerp(q.copy(seenFrom).sub(centre).normalize().multiplyScalar(0.5).addScaledVector(rightW, 0.85).addScaledVector(upAt.applyQuaternion(frame.quaternion), 0.2).normalize(), last).normalize();
      }
      moon.position.copy(p);
      moon.scale.setScalar(size * 1.012);
      moon.rotation.y = 1.2 + e * 0.02;
      moonU.uAlpha.value = grey;
      const lay = (w, at, sx, sy, sz, spin) => {
        frame.localToWorld(w.mesh.position.copy(at));
        w.mesh.scale.set(sx, sy, sz).multiplyScalar(R);
        w.mesh.rotation.set(spin * 0.7, spin, spin * 0.4);
        w.u.uTime.value = e;
        w.u.uShow.value = 1;
        w.u.uRim.value = 0;
      };
      // (lumpy at first, a ball when it is large)
      const lumpy = 0.16 * (1 - smooth(t, 10, 12.6));
      core.mesh.visible = size > 0.001 && grey < 0.999;
      if (core.mesh.visible) {
        lay(core, p, size * (1 + lumpy) * swell, size * (1 - lumpy) * swell, size * swell, e * 0.5);
        core.u.uCool.value = smooth(t, 12, 15);
        core.u.uWound.value = Math.min(1, 0.7 * knock);
        let last = -1;
        MERGES.forEach((m, i) => { if (t > m) last = i; });
        core.u.uWave.value = last < 0 || t - MERGES[last] > 2 ? 0 : t - MERGES[last];
        if (last < 0) core.u.uHit.value.set(0.4, 0.5, 0.75).normalize();
        else sideOf(last, core.u.uHit.value).applyQuaternion(frame.quaternion);
      }
      pieces.forEach((w, i) => {
        const m = MERGES[i];
        w.mesh.visible = t > 6.6 + i * 0.25 && t < m;
        if (!w.mesh.visible) return;
        pieceAt(i, t, from);
        const r = PIECES[i] * smooth(t, 6.6 + i * 0.25, 7.8 + i * 0.3);
        // (the pull of the greater one draws it out long just before it strikes)
        const pull = smooth(t, m - 0.7, m);
        lay(w, from, r * (1.25 + 0.5 * pull), r * (0.8 - 0.14 * pull), r * (1 - 0.18 * pull), e * (0.9 + 0.2 * i) + i * 2);
        if (pull > 0) {
          side.copy(p).sub(from).normalize().applyQuaternion(frame.quaternion);
          w.mesh.quaternion.slerp(spun.setFromUnitVectors(X, side), pull);
        }
        w.u.uCool.value = 0;
        w.u.uWound.value = 0.5 * smooth(t, m - 0.5, m);
        w.u.uHit.value.copy(side.copy(p).sub(from).normalize()).applyQuaternion(frame.quaternion);
      });
      sprays.forEach((x, i) => {
        const since = t - MERGES[i];
        x.points.visible = since > 0 && since < 2.3;
        if (!x.points.visible) return;
        x.u.uSince.value = since;
        x.u.uR.value = size;
        x.u.uC.value.copy(p);
        sideOf(i, x.u.uDir.value);
      });
      disk.visible = age > 0 && t < 13.5;
      vapour.visible = disk.visible;
      vapour.quaternion.copy(tilt);
      diskU.uAge.value = Math.max(0, age);
      diskU.uOn.value = 0.35 + 0.65 * smooth(age, 1, 3.2) - 0.55 * smooth(t, 9.5, 12) - 0.45 * smooth(t, 11.8, 13.4);
      diskU.uEat.value = smooth(t, 7.5, 9);
      diskU.uMoon.value.copy(p);
      moonGlow.mesh.position.copy(p);
      moonGlow.u.uShow.value = 0.35 * smooth(t, 7.2, 8.5) * (1 - smooth(t, 12.5, 15)) + 0.9 * knock;
      splash.visible = age > 0 && age < 8.4;
      splashU.uAge.value = age;
      splashU.uH.value = renderer.domElement.height;
      splashU.uMoon.value.copy(p);
      rocks.visible = age > 0 && t < 12.4;
      if (rocks.visible) {
        for (let i = 0; i < COUNT; i++) {
          const b = bits[i];
          const out = smooth(age, b.lag * 0.4, 1.1 + b.lag); // (from the wound into the ring)
          const a = b.a + age * 0.75 / b.r ** 1.5;
          const rock = inRing(a, b.r, from);
          rock.y += b.high;
          rock.lerpVectors(q.copy(hitAt), rock, out);
          if (out < 1) rock.setLength(Math.max(rock.length(), 1.12)); // (round the Earth, not through it)
          const go = smooth(t, b.join - 0.4, b.join + 1.1);
          if (go > 0) rock.lerp(q.copy(p).addScaledVector(side.set(Math.sin(b.spin * 5), Math.cos(b.spin * 7), Math.sin(b.spin * 3)), size * 0.5), go);
          dummy.position.copy(rock);
          dummy.rotation.set(e * 0.7 + b.spin, e * 0.5 + b.spin, 0);
          dummy.scale.setScalar(go >= 0.999 ? 0 : b.size * smooth(age, 0, 0.3) * (1 - 0.6 * go));
          dummy.updateMatrix();
          rocks.setMatrixAt(i, dummy.matrix);
        }
        rocks.instanceMatrix.needsUpdate = true;
        rockMat.emissiveIntensity = 0.4 + 2.2 * Math.exp(-age * 0.55);
      }

      showerU.uShow.value = smooth(t, 12.6, 14.2) * (1 - smooth(t, 19, 22));
      shower.visible = showerU.uShow.value > 0.001 && clouds.visible;
      plumeU.uT.value = e;
      plumeU.uShow.value = smooth(t, 12.4, 13.8) * (1 - smooth(t, 18.5, 21.5));
      plume.visible = plumeU.uShow.value > 0.001;
      if (plume.visible && !sited) {
        // (where the eye sees them: on the left, against the dark)
        sited = true;
        const eyeAt = frame.worldToLocal(seenFrom.clone()).normalize();
        const right = rightW.clone().applyQuaternion(frame.quaternion.clone().invert()).normalize();
        const upAt = new THREE.Vector3().crossVectors(eyeAt, right).normalize();
        [[-0.54, 0.6, 0.59], [-0.76, 0.08, 0.64], [-0.56, -0.44, 0.7]].forEach(([x, y, z], i) => plumeU.uSite.value[i].set(0, 0, 0).addScaledVector(right, x).addScaledVector(upAt, y).addScaledVector(eyeAt, z).normalize());
        plumeU.uWind.value.copy(upAt).multiplyScalar(0.55).addScaledVector(right, -0.45);
      }

    },
    // under water, over the picture
    over(e) {
      const t = e - LEAD;
      const dive = smooth(t, DIVE_IN, DIVE_IN + 1.1) * (1 - smooth(t, DIVE_OUT + MORE - 1.1, DIVE_OUT + MORE));
      const flying = smooth(t, FLY_IN, FLY_IN + 1.1) * (t < DIVE_IN + 1.2 ? 1 : 0);
      if (dive <= 0.001 && flying <= 0.001) return;
      seaU.uT.value = e;
      seaU.uD.value = t - DIVE_IN;
      seaU.uShow.value = dive;
      seaU.uAspect.value = innerWidth / innerHeight;
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      if (flying > 0.001) {
        oceanU.uD.value = t - FLY_IN;
        oceanU.uDip.value = smooth(t, DIVE_IN - 1.1, DIVE_IN + 0.6);
        oceanU.uShow.value = flying;
        renderer.render(ocean, flat);
      }
      if (dive > 0.001) renderer.render(under, flat);
      renderer.autoClear = auto;
    },
    // the word, the line of time and the note below
    words_(e, title, timeEl, note) {
      const t = told(e - LEAD);
      let k = WORD_AT.findIndex(([a, z]) => t >= a && t < z);
      if (e - LEAD > WORD_AT[3][1] && e - LEAD < WORD_AT[3][1] + MORE) k = -1; // (the word has had its time)
      const own = k === 3 ? e - LEAD : t;
      title.canvas.style.opacity = k >= 0 ? Math.max(0, Math.min(1, (own - WORD_AT[k][0]) / 0.7, (WORD_AT[k][1] - own) / 0.9)) : 0;
      title.draw(e, k, k >= 0 ? WORD_AT[k][0] + LEAD - 100 : 0, k >= 0 ? WORD_AT[k][1] + LEAD + 1000 : 0);
      const time = t < 0 ? tx.start : tx.times[t < 12 ? 0 : t < 19 ? 1 : t < 26 ? 2 : t < 33 ? 3 : t < 40.5 ? 4 : 5];
      if (timeEl.textContent !== time) timeEl.textContent = time;
      const line = t < HIT - 1.5 ? tx.early : tx.notes[t < 12 ? 0 : t < 26 ? 1 : t < 33 ? 2 : 3];
      if (note.textContent !== line) note.textContent = line;
      note.style.color = "rgba(255,255,255,.6)";
    },
    dispose() {
      ended = true;
      rocks.dispose();
      for (const x of trash) x.dispose();
      flash.remove();
    },
  };
}

export function playEarthScene(options) {
  playSunScene({ ...options, after: makeStory });
}
