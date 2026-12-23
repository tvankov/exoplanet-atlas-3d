// The scene of the station "Erde" (Entwurf B). It begins with the glowing young Earth, where the scene "Sonne" ends, and stays by this one
// planet: Theia strikes and the Moon gathers; the lava cools, it rains; the sea rises; life in the water; and the Earth of today.
// An artist's picture: nobody has seen the young Earth, sizes and distances are not to scale. What is known (NASA): the Earth formed about
// 4.5 billion years ago; a collision with a body about as large as Mars is the leading explanation of the Moon, not a proven one; zircon
// crystals speak for liquid water by about 4.4 billion years ago; the oldest traces of life are at least 3.5 billion years old, and where
// and how life began is open.
import * as THREE from "three";
import { createTitle } from "./bigbangtitle.js";
import { CSS } from "./starscene.js";
import { makeBurst } from "./burst.js";
import { rockLight } from "./rocklight.js";

const TEXT = {
  de: {
    words: [["MOND"], ["REGEN"], ["OZEAN"], ["LEBEN"], ["DU"]],
    times: ["Noch glühend, vor etwa 4,5 Milliarden Jahren", "Vor etwa 4,4 Milliarden Jahren", "Bald darauf", "Vor mindestens 3,5 Milliarden Jahren", "Über Milliarden Jahre wandern die Kontinente", "Heute"],
    notes: [
      "Der Einschlag von Theia ist die führende Erklärung für den Mond, aber nicht bewiesen (NASA).",
      "Künstlerische Freiheit: Wie die junge Erde aussah, weiß niemand.",
      "Wo und wie das Leben begann, ist offen. Gezeigt sind einfache Zellen, stark vergrößert.",
      "Künstlerische Freiheit: Die Wege der Kontinente sind nicht nachgezeichnet. Größen nicht maßstabsgetreu.",
    ],
    next: "Weiter ›",
    more: "Frei erkunden",
    again: "Noch einmal",
    skip: "Überspringen ›",
    sound: "Ton aus",
    soundOn: "Ton an",
  },
  en: {
    words: [["MOON"], ["RAIN"], ["OCEAN"], ["LIFE"], ["YOU"]],
    times: ["Still glowing, about 4.5 billion years ago", "About 4.4 billion years ago", "Soon after", "At least 3.5 billion years ago", "Over billions of years the continents wander", "Today"],
    notes: [
      "A collision with Theia is the leading explanation of the Moon, not a proven one (NASA).",
      "Artistic freedom: nobody knows what the young Earth looked like.",
      "Where and how life began is open. Simple cells, shown hugely enlarged.",
      "Artistic freedom: the paths of the continents are not traced. Sizes are not to scale.",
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
const DIVE_IN = 25.6, DIVE_OUT = 33.0; // under water
const END_AT = 45.0;
const WORD_AT = [[6.4, 10.8], [13.2, 17.6], [20.2, 24.6], [27.2, 31.8], [40.4, 44.9]];

const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

const NOISE = `
  float hash(vec3 p){ p = fract(p*0.3183099+vec3(0.1,0.2,0.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<OCT;i++){ s+=a*noise(p); p=p*2.03+1.7; a*=0.5; } return s; }`;

const GLOBE_VERT = `
  varying vec3 vObj, vN, vPos;
  void main(){ vObj = normalize(position); vN = normalize(mat3(modelMatrix)*vObj); vec4 p = modelMatrix*vec4(position,1.0); vPos = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`;

const GLOBE_FRAG = `
  precision highp float;
  varying vec3 vObj, vN, vPos;
  uniform float uT, uMolten, uSea, uMap, uGreen, uCloud, uStorm, uLights, uSeed, uHot;
  uniform vec3 uL, uHit;
  uniform sampler2D uDay, uNight, uSky;
  ${NOISE}
  // (the longitude jumps once round: counted both ways, the one without a jump here is taken, or a dashed line shows)
  vec2 uvOf(vec3 n){ float a = atan(n.z, -n.x)/6.2831853, b = fract(a); a = fract(a+0.5)-0.5; return vec2(fwidth(a) <= fwidth(b)+0.0001 ? a : b, asin(clamp(n.y,-1.0,1.0))/3.14159265 + 0.5); }
  void main(){
    vec3 n = normalize(vObj), N = normalize(vN), V = normalize(cameraPosition - vPos);
    float facing = max(dot(N,V), 0.0), sun = dot(N, uL), day = smoothstep(-0.12, 0.55, sun);
    vec3 q = n*2.2 + uSeed;
    float h = fbm(q + fbm(q*1.7)*0.9);                 // the lie of the land
    float fine = fbm(n*13.0 + uSeed);
    // bare rock
    vec3 rock = mix(vec3(0.07,0.055,0.05), vec3(0.27,0.21,0.17), smoothstep(0.3,0.75,h*0.7+fine*0.4));
    vec3 col = rock;
    // the sea that rises over it
    float level = mix(0.12, 0.66, uSea);
    float water = smoothstep(level+0.012, level-0.012, h) * step(0.001, uSea);
    vec3 deep = mix(vec3(0.015,0.09,0.2), vec3(0.03,0.27,0.38), smoothstep(level-0.12, level, h));
    col = mix(col, deep, water);
    float wet = water;
    // the Earth of today: its lands come in warped and drift to where they are
    if (uMap > 0.001) {
      float off = 1.0 - smoothstep(0.0, 1.0, uMap);
      vec3 w = vec3(noise(n*1.7+4.0), noise(n*1.7+9.0), noise(n*1.7+15.0)) - 0.5;
      vec3 m = normalize(n + w*off*1.3);
      vec3 photo = texture2D(uDay, uvOf(m)).rgb;
      float sea = smoothstep(0.0, 0.08, photo.b - max(photo.r, photo.g*0.9));
      float lum = dot(photo, vec3(0.3,0.55,0.15));
      vec3 bare = vec3(1.15,0.86,0.6)*lum;
      photo = mix(mix(bare, photo, uGreen), photo, sea);
      float show = smoothstep(0.0, 0.3, uMap);
      col = mix(col, photo*1.08, show);
      wet = mix(wet, sea, show);
    }
    // light of the Sun, its glint on the water
    vec3 lit = col*(vec3(1.0,0.95,0.86)*day*1.3 + vec3(0.025,0.03,0.05));
    vec3 H = normalize(uL + V);
    lit += vec3(1.0,0.86,0.62)*pow(max(dot(N,H),0.0), 70.0)*wet*day*0.75;
    // lava: seas of it and bright cracks, the more the younger
    if (uMolten > 0.001) {
      float flow = fbm(n*4.5 + uSeed + vec3(uT*0.05, 0.0, -uT*0.035));
      float crack = 1.0 - abs(fbm(n*6.5 + flow*1.5 + uSeed)*2.0 - 1.0);
      float veins = smoothstep(mix(0.985,0.84,uMolten), 1.0, crack);
      float pool = smoothstep(mix(0.75,0.46,uMolten), mix(0.8,0.62,uMolten), flow);
      float heat = clamp(veins + pool*(0.55+0.6*fbm(n*19.0 - vec3(uT*0.12))), 0.0, 1.0) * smoothstep(0.0,0.25,uMolten) * (1.0 - water);
      vec3 glow = mix(vec3(0.55,0.04,0.0), vec3(1.0,0.34,0.02), smoothstep(0.15,0.65,heat));
      glow = mix(glow, vec3(1.25,0.95,0.45), smoothstep(0.7,1.0,heat));
      lit = mix(lit, glow*(0.75+0.45*facing), smoothstep(0.02,0.4,heat));
    }
    // the wound where Theia went in
    float near = max(dot(n, uHit), 0.0);
    lit += uHot*vec3(1.4,0.62,0.14)*pow(near, 7.0)*(0.7+0.8*fbm(n*9.0+uT*0.3));
    // clouds: of the early world thick and wild, of today from the picture
    if (uCloud > 0.001) {
      float c = cos(uT*0.035), s = sin(uT*0.035);
      vec3 m = vec3(c*n.x - s*n.z, n.y, s*n.x + c*n.z);
      float early = smoothstep(0.42, 0.72, fbm(m*vec3(2.4,4.2,2.4) + fbm(m*3.0 + uT*0.04)*1.6));
      float today = texture2D(uSky, uvOf(m)).r;
      float amount = clamp(mix(early*(1.0+uStorm*0.6), today*1.1, smoothstep(0.2,0.8,uMap))*uCloud, 0.0, 0.95);
      vec3 white = mix(vec3(0.9,0.92,0.95), vec3(0.42,0.44,0.5), uStorm)*(day*1.15 + 0.035);
      lit = mix(lit, white, amount);
      // lightning inside them
      float cell = noise(m*9.0 + floor(uT*7.0)*3.7);
      lit += uStorm*vec3(0.75,0.82,1.0)*smoothstep(0.86,0.95,cell)*early*step(0.6, noise(vec3(floor(uT*7.0), 1.0, 2.0)))*1.5;
    }
    // the lights of the towns, in the night
    if (uLights > 0.001) {
      vec3 town = texture2D(uNight, uvOf(n)).rgb;
      float t = smoothstep(0.04, 0.45, max(town.r, town.g));
      lit += vec3(1.0,0.76,0.4)*t*uLights*(1.0 - smoothstep(-0.2,0.12,sun))*2.4;
    }
    // the air at the edge
    vec3 air = mix(vec3(0.35,0.6,1.0), vec3(1.0,0.42,0.12), uMolten);
    lit += air*pow(1.0-facing, 3.0)*(0.15 + 0.85*max(smoothstep(-0.3,0.4,sun), uMolten*0.7));
    gl_FragColor = vec4(lit, 1.0);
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
    vec3 air = mix(vec3(0.3,0.56,1.0), vec3(1.0,0.36,0.08), uMolten);
    gl_FragColor = vec4(air*ring*side*0.75*uShow, 1.0);
  }`;

const MOON_FRAG = `
  precision highp float;
  varying vec3 vObj, vN, vPos;
  uniform float uForm, uHot;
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
    gl_FragColor = vec4(col, 1.0);
  }`;

const RAIN_VERT = `
  uniform float uT, uShow;
  attribute vec3 aSeed; // chance, which end
  varying float vA;
  void main(){
    float fall = fract(uT*(0.8+0.5*aSeed.x) + aSeed.y);
    float r = 1.11 - 0.105*fall - aSeed.z*0.032;
    vec4 p = modelViewMatrix*vec4(position*r, 1.0);
    vA = uShow*smoothstep(0.0,0.2,fall)*(1.0-smoothstep(0.8,1.0,fall))*(1.0 - 0.8*aSeed.z);
    gl_Position = projectionMatrix*p;
  }`;
const RAIN_FRAG = `precision highp float; varying float vA; void main(){ gl_FragColor = vec4(vec3(0.7,0.83,1.0)*vA, 1.0); }`;

// under water: light from above, the mats of stone that the first cells built, and cells: balls, rods and threads, without a nucleus
const SEA_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uShow, uAspect;
  ${NOISE}
  float cap(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa - ba*clamp(dot(pa,ba)/max(dot(ba,ba),1e-5),0.0,1.0)); }
  float one(float k){ return fract(sin(k*78.233)*43758.5453); }
  void main(){
    vec2 p = (vUv - 0.5)*vec2(uAspect, 1.0);
    float up = vUv.y;
    vec3 col = mix(vec3(0.004,0.035,0.055), vec3(0.03,0.27,0.3), pow(up, 1.6));
    // shafts of light
    float a = p.x/(1.35 - p.y) ;
    float ray = noise(vec3(a*9.0, uT*0.22, 1.0))*0.6 + noise(vec3(a*23.0, uT*0.4, 5.0))*0.4;
    col += vec3(0.16,0.5,0.45)*smoothstep(0.45,0.85,ray)*pow(up,1.4)*0.75;
    col += vec3(0.5,0.9,0.8)*pow(smoothstep(0.82,1.0,up),2.0)*(0.25+0.5*fbm(vec3(p.x*7.0, up*20.0, uT*0.5)));
    // the floor with its rounded mounds, far and near
    for (int L=0; L<2; L++) {
      float f = float(L);
      float x = p.x*(3.4 - f) + f*5.3 + uT*0.012*(1.0+f);
      float cell = floor(x), fx = fract(x) - 0.5;
      float high = 0.07 + 0.11*one(cell + f*13.0);
      float top = -0.40 + 0.09*(1.0-f) - f*0.07 + high*sqrt(max(0.0, 1.0 - fx*fx*4.4)) + 0.02*noise(vec3(x*6.0, f, 0.0));
      float in_ = smoothstep(0.004, -0.004, p.y - top);
      float band = 0.7 + 0.3*sin((p.y - top)*240.0 + noise(vec3(x*4.0))*4.0);
      vec3 stone = mix(vec3(0.012,0.07,0.08), vec3(0.02,0.04,0.035), f)*band + vec3(0.06,0.2,0.14)*smoothstep(-0.035, 0.0, p.y - top);
      col = mix(col, stone, in_);
    }
    // specks that drift
    for (int L=0; L<2; L++) {
      float f = float(L);
      vec2 g = p*(16.0 + 14.0*f) + vec2(sin(uT*0.2+f)*0.6, -uT*(0.22 + 0.1*f));
      vec2 c = floor(g), d = fract(g) - 0.5;
      float r = hash(vec3(c, f));
      col += vec3(0.5,0.85,0.75)*step(0.82,r)*smoothstep(0.13,0.0,length(d - (r-0.9)*2.0))*0.3;
    }
    // the cells
    for (int i=0; i<19; i++) {
      float k = float(i)+1.0;
      float depth = fract(k*0.618034);                 // 0 far and faint, 1 near
      float size = 0.012 + 0.027*depth*depth;
      vec2 at = vec2((fract(k*0.7548777+0.13)-0.5)*uAspect*0.95, (fract(k*0.5698403+0.31)-0.5)*0.72 + 0.07);
      at += vec2(sin(uT*(0.2+0.3*one(k*7.0)) + k), cos(uT*(0.17+0.25*one(k*9.0)) + k*2.0))*0.03;
      float turn = one(k*11.0)*6.28 + uT*(one(k*13.0)-0.5)*0.5;
      vec2 axis = vec2(cos(turn), sin(turn));
      float kind = fract(k*0.381966 + 0.2), d;
      if (kind < 0.33) d = length(p - at) - size;                                          // a ball
      else if (kind < 0.7) d = cap(p, at - axis*size*1.3, at + axis*size*1.3) - size*0.75; // a rod
      else {                                                                                // a thread of cells
        d = 9.0;
        for (int j=-3; j<=3; j++) {
          float s = float(j);
          vec2 bend = vec2(-axis.y, axis.x)*sin(s*0.7 + uT*0.8 + k)*size*0.7;
          d = min(d, length(p - at - axis*s*size*1.15 - bend) - size*0.6);
        }
      }
      float soft = 0.002 + (1.0-depth)*0.012;
      float body = smoothstep(soft, -soft, d);
      float skin = exp(-abs(d)/(size*0.18 + soft));
      vec3 tint = mix(vec3(0.3,0.95,0.6), vec3(0.45,0.8,1.0), one(k*19.0));
      float bright = 0.5 + 0.5*depth;
      col = mix(col, tint*(0.22 + 0.2*noise(vec3(p*130.0/(1.0+depth), k))), body*0.6*bright);
      col += tint*(skin*0.55 + exp(-max(d,0.0)/(size*1.6))*0.1)*bright;
    }
    col *= 1.0 - 0.45*dot(p,p);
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
const farAt = curve([[0, 1.05], [2.5, 1.55], [5.5, 1.45], [8.5, 2.15], [11, 2.15], [14.5, 1.12], [22, 1.05], [23.5, 1.02], [DIVE_IN + 0.6, 0.5], [DIVE_OUT - 0.8, 0.62], [36, 1.08], [45, 1.04], [60, 1.0]]);
const moltenAt = curve([[0, 1], [5, 0.92], [6.5, 1], [11, 0.85], [14, 0.3], [17.5, 0.04], [20, 0]]);
const seaAt = curve([[16.5, 0], [19, 0.35], [23, 0.92], [26, 1]]);
const cloudAt = curve([[11, 0], [13.5, 1], [18, 1], [22, 0.55], [26, 0.45], [33, 0.5], [39, 0.75], [45, 0.8]]);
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
  const start = ac.currentTime;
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
    for (const [at, level] of points) g.gain.linearRampToValueAtTime(level, start + at);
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
    o.start(start + from);
    o.stop(start + to + 0.1);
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
    src.start(start + from, Math.random() * 2);
    src.stop(start + to + 0.1);
    return filter;
  };
  const sway = (param, rate, depth, from, to) => {
    const o = ac.createOscillator();
    o.frequency.value = rate;
    const g = ac.createGain();
    g.gain.value = depth;
    o.connect(g).connect(param);
    o.start(start + from);
    o.stop(start + to + 0.1);
  };
  const blow = (at, force, long) => {
    const g = swell([[at, 0], [at + 0.04, force]]);
    g.gain.exponentialRampToValueAtTime(0.001, start + at + long);
    noise(brown, "lowpass", 150, g, at, at + long).frequency.exponentialRampToValueAtTime(48, start + at + long);
    const o = osc(72, g, at, at + long);
    o.frequency.setValueAtTime(72, start + at);
    o.frequency.exponentialRampToValueAtTime(27, start + at + long * 0.6);
  };
  chord([55, 82.4, 110], [[0, 0], [2, 0.09], [11, 0.07], [26, 0.06], [34, 0.05], [50, 0]]);
  // fire under the crust
  sway(noise(brown, "lowpass", 170, swell([[0, 0], [1, 0.4], [11, 0.3], [15, 0.08], [17, 0]]), 0, 17).frequency, 0.4, 60, 0, 17);
  // Theia: it comes, it strikes, the Moon gathers
  noise(brown, "lowpass", 90, swell([[2, 0], [HIT - 0.15, 0.85], [HIT, 0]]), 2, HIT).frequency.linearRampToValueAtTime(320, start + HIT);
  blow(HIT, 1.35, 4.4);
  blow(HIT + 0.7, 0.4, 2);
  chord([146.8, 220, 293.7], [[7, 0], [9.5, 0.09], [11.5, 0.05], [13, 0]]);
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
    g.gain.exponentialRampToValueAtTime(0.001, start + at + 0.13);
    const f = 350 + Math.random() * 700;
    const o = osc(f, g, at, at + 0.14);
    o.frequency.setValueAtTime(f, start + at);
    o.frequency.exponentialRampToValueAtTime(f * 1.8, start + at + 0.11);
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

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

let playing = false;
// onNext: the visitor goes on; onMore: to the map; a skip closes the scene and nothing else happens
export function playEarthScene({ lang, onNext, onMore }) {
  if (playing) return;
  playing = true;
  const tx = TEXT[lang] ?? TEXT.en;
  const style = el("style");
  style.textContent = CSS;
  const root = el("div", "st-scene");
  const canvas = el("canvas");
  canvas.setAttribute("aria-hidden", "true");
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch {
    playing = false;
    return onMore?.(); // no WebGL: the map instead
  }
  const phone = Math.min(innerWidth, innerHeight) < 700;
  let fine = Math.min(phone ? 1.6 : 1.8, devicePixelRatio || 1); // (lowered if the device is slow)
  renderer.autoClear = false;

  const trash = [];
  const keep = (x) => (trash.push(x), x);
  let seed = 23;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const blank = keep(new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1));
  blank.needsUpdate = true;
  const loader = new THREE.TextureLoader();
  let ended = false;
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
  const maps = { uDay: picture("textures/earth_day_4k.jpg", {}), uNight: picture("textures/earth_lights_4k.jpg", {}), uSky: picture("textures/earth_clouds.jpg", {}) };
  const moonMap = picture("textures/moon.jpg", {});

  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 200);
  const sunDir = new THREE.Vector3();
  const uL = { value: sunDir };
  const globe = (values) => ({ uT: { value: 0 }, uMolten: { value: 1 }, uSea: { value: 0 }, uMap: { value: 0 }, uGreen: { value: 0 }, uCloud: { value: 0 }, uStorm: { value: 0 }, uLights: { value: 0 }, uSeed: { value: 0 }, uHot: { value: 0 }, uHit: { value: new THREE.Vector3(0, 1, 0) }, uL, ...maps, ...values });
  const globeMat = (uniforms, octaves) => keep(new THREE.ShaderMaterial({ defines: { OCT: octaves }, vertexShader: GLOBE_VERT, fragmentShader: GLOBE_FRAG, uniforms }));
  const ball = keep(new THREE.SphereGeometry(1, phone ? 96 : 144, phone ? 64 : 96));

  const earthU = globe();
  const earth = new THREE.Mesh(ball, globeMat(earthU, phone ? 4 : 5));
  world.add(earth);
  const haloU = { uMolten: earthU.uMolten, uShow: { value: 1 }, uL };
  const halo = new THREE.Mesh(ball, keep(new THREE.ShaderMaterial({ vertexShader: GLOBE_VERT, fragmentShader: HALO_FRAG, uniforms: haloU, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  halo.scale.setScalar(1.14);
  world.add(halo);

  const theiaU = globe({ uSeed: { value: 9.3 } });
  const theia = new THREE.Mesh(ball, globeMat(theiaU, 4));
  world.add(theia);

  const moonU = { uForm: { value: 0 }, uHot: { value: 1 }, uL, uMoon: moonMap };
  const moon = new THREE.Mesh(ball, keep(new THREE.ShaderMaterial({ defines: { OCT: 4 }, vertexShader: GLOBE_VERT, fragmentShader: MOON_FRAG, uniforms: moonU })));
  moon.scale.setScalar(0.27); // (truly 0.27 of the Earth across)
  world.add(moon);

  // stars behind
  {
    const n = phone ? 1400 : 2600, pos = [], col = [];
    for (let i = 0; i < n; i++) {
      const h = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - h * h), l = 0.15 + rnd() ** 4 * 0.85;
      pos.push(Math.cos(a) * q * 60, h * 60, Math.sin(a) * q * 60);
      col.push(l, l * 0.95, l * (0.85 + rnd() * 0.3));
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    world.add(new THREE.Points(g, keep(new THREE.PointsMaterial({ size: 1.4, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false }))));
  }

  // the rocks thrown out: round the Earth for a while, then they gather where the Moon grows
  const lamp = new THREE.PointLight(0xfff1dd, 2.6, 0, 0);
  world.add(lamp, new THREE.AmbientLight(0x2a1c16, 1.4));
  const COUNT = phone ? 260 : 460;
  const rockGeo = keep(new THREE.IcosahedronGeometry(1, 1));
  {
    const p = rockGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.45 * Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 + x * 2.2);
      p.setXYZ(i, x * k, y * k * 0.8, z * k);
    }
    rockGeo.computeVertexNormals();
  }
  const rockMat = keep(rockLight(new THREE.MeshLambertMaterial({ color: 0x7a5646, emissive: 0x3a1004, flatShading: true }), "earth"));
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, COUNT);
  rocks.frustumCulled = false;
  world.add(rocks);
  const bits = Array.from({ length: COUNT }, () => ({ a: rnd() * 6.2832, r: 1.35 + rnd() ** 1.4 * 1.25, high: (rnd() - 0.5) * 0.22, size: 0.008 + rnd() ** 4 * 0.05, spin: rnd() * 6, lag: rnd() * 0.5, join: 7.6 + rnd() * 3.0 }));

  const burst = makeBurst(phone ? { fire: 55, smoke: 85, sparks: 0, long: 6 } : { fire: 85, smoke: 130, sparks: 0, long: 6 }, 29);
  world.add(burst.points);
  trash.push(burst);

  // the rain
  const rainU = { uT: { value: 0 }, uShow: { value: 0 } };
  {
    const n = phone ? 1500 : 2800, pos = new Float32Array(n * 6), s = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const h = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - h * h), x = Math.cos(a) * q, y = h, z = Math.sin(a) * q, speed = rnd(), phase = rnd();
      pos.set([x, y, z, x, y, z], i * 6);
      s.set([speed, phase, 0, speed, phase, 1], i * 6);
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(s, 3));
    const rain = new THREE.LineSegments(g, keep(new THREE.ShaderMaterial({ vertexShader: RAIN_VERT, fragmentShader: RAIN_FRAG, uniforms: rainU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    rain.frustumCulled = false;
    rain.name = "rain";
    world.add(rain);
  }
  const rain = world.getObjectByName("rain");

  // under water
  const seaU = { uT: { value: 0 }, uShow: { value: 0 }, uAspect: { value: 1 } };
  const under = new THREE.Scene();
  const quad = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), keep(new THREE.ShaderMaterial({ defines: { OCT: 3 }, vertexShader: QUAD_VERT, fragmentShader: SEA_FRAG, uniforms: seaU, transparent: true, depthTest: false, depthWrite: false })));
  quad.frustumCulled = false;
  under.add(quad);
  const flat = new THREE.Camera();

  const soundBtn = el("button", "st-top", tx.sound);
  soundBtn.type = "button";
  soundBtn.style.left = "12px";
  const skip = el("button", "st-top", tx.skip);
  skip.type = "button";
  skip.style.right = "12px";
  const timeEl = el("div", "bb-time", tx.times[0]);
  const note = el("div", "st-note", tx.notes[1]);
  note.style.color = "rgba(255,255,255,.6)";
  const endBox = el("div", "st-end");
  const next = el("button", "st-next", tx.next);
  next.type = "button";
  const more = el("button", "st-more", tx.more);
  more.type = "button";
  const again = el("button", "st-again", "↻");
  again.type = "button";
  again.title = tx.again;
  again.setAttribute("aria-label", tx.again);
  const row = el("div", "st-row");
  row.append(again, more);
  endBox.append(next, row);
  const title = createTitle(lang, { words: tx.words, styles: [3, 3, 3, 3, 3] });
  root.append(canvas, title.canvas, timeEl, note, endBox, soundBtn, skip);
  document.head.append(style);
  document.body.append(root);

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(fine);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, 0, h * 0.07, w, h); // (a little above the middle, the words stand below)
    camera.updateProjectionMatrix();
    seaU.uAspect.value = w / h;
    title.resize();
  };
  resize();
  addEventListener("resize", resize);

  let sound = makeSound(); // (the scene is opened by a tap, so the sound may start)
  sound?.ac.resume?.().catch(() => {});
  let muted = false;
  soundBtn.addEventListener("click", () => {
    muted = !muted;
    if (sound) sound.master.gain.value = muted ? 0 : 0.68;
    soundBtn.textContent = muted ? tx.soundOn : tx.sound;
  });

  // a finger (or the mouse) turns the planet at any moment; let go, and it swings on a little
  const look = { yaw: 0, pitch: 0, vy: 0, vp: 0, id: null, x: 0, y: 0, at: 0 };
  const turn = (dy, dp) => {
    look.yaw -= dy;
    look.pitch = Math.max(-1.0, Math.min(1.0, look.pitch + dp));
  };
  root.style.touchAction = "none";
  root.style.cursor = "grab";
  root.addEventListener("pointerdown", (e) => {
    if (look.id !== null || e.target.closest("button")) return;
    Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, vy: 0, vp: 0 });
    root.setPointerCapture?.(e.pointerId);
  });
  root.addEventListener("pointermove", (e) => {
    if (e.pointerId !== look.id) return;
    const dy = (e.clientX - look.x) * 0.006, dp = (e.clientY - look.y) * 0.005;
    const span = Math.max(0.008, (e.timeStamp - look.at) / 1000);
    turn(dy, dp);
    Object.assign(look, { x: e.clientX, y: e.clientY, at: e.timeStamp, vy: Math.max(-5, Math.min(5, dy / span)), vp: Math.max(-4, Math.min(4, dp / span)) });
  });
  const letGo = (e) => {
    if (e.pointerId !== look.id) return;
    look.id = null;
    if (e.timeStamp - look.at > 90) look.vy = look.vp = 0;
  };
  root.addEventListener("pointerup", letGo);
  root.addEventListener("pointercancel", letGo);

  let t = 0, last = performance.now(), raf = 0, slow = 1 / 60, changed = performance.now() + 1500;
  const api = { hold: false, seek: (x) => (t = x) };
  if (new URLSearchParams(location.search).has("dev")) window.__earth = api;

  const dummy = new THREE.Object3D();
  const Y = new THREE.Vector3(0, 1, 0);
  const hitDir = new THREE.Vector3(0.48, 0.68, 0.55).normalize(); // (where Theia strikes: upper right, towards us)
  const hitAt = new THREE.Vector3(), from = new THREE.Vector3(), side = new THREE.Vector3(), moonAt = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
  const back = new THREE.Quaternion();
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.05, 0, -0.42)); // (the ring of rubble, seen open)

  const draw = () => {
    const aspect = innerWidth / innerHeight;
    const half = Math.tan(THREE.MathUtils.degToRad(18));
    // (far enough that the globe takes this much of the narrower side)
    const fit = 1 / (half * Math.min(aspect * 0.74, 0.5));
    // the eye goes slowly round one way only
    const yaw = 0.018 * t + look.yaw, pitch = 0.08 + 0.05 * smooth(t, 6, 12) + 0.34 * smooth(t, 35, 44) + look.pitch;
    const far = fit * farAt(t);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * far, Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far);
    camera.lookAt(0, 0, 0);
    const age = t - HIT;
    if (age > 0 && age < 1.3) camera.position.y += Math.sin(age * 30) * Math.exp(-age * 3) * far * 0.012;
    camera.updateMatrixWorld();
    // the Sun stands to the left; at the end it goes behind, so that the night and its lights come into view
    const sunYaw = -0.95 + 0.018 * t - 1.35 * smooth(t, 37.5, 45);
    sunDir.set(Math.sin(sunYaw), 0.34, Math.cos(sunYaw)).normalize();
    lamp.position.copy(sunDir).multiplyScalar(40);

    // the Earth
    earthU.uT.value = t;
    earthU.uMolten.value = moltenAt(t);
    earthU.uSea.value = seaAt(t);
    earthU.uCloud.value = cloudAt(t);
    earthU.uStorm.value = stormAt(t);
    earthU.uMap.value = smooth(t, DIVE_OUT - 0.4, 40.5);
    earthU.uGreen.value = smooth(t, 35.5, 40);
    earthU.uLights.value = smooth(t, 40, 43.5);
    earth.rotation.y = 3.21 + t * 0.045; // (so that at the end Europe lies before us, in the evening)
    earthU.uHot.value = age > 0 ? smooth(age, 0, 0.25) * Math.exp(-Math.max(0, age - 0.5) * 0.45) : 0;
    earth.updateMatrixWorld();
    earthU.uHit.value.copy(hitDir).applyQuaternion(back.copy(earth.quaternion).invert());
    haloU.uShow.value = 1 - 0.5 * earthU.uStorm.value;

    // Theia: on a bent path, ever faster, and into the Earth
    theia.visible = age < 0.9;
    if (theia.visible) {
      const come = Math.min(1, Math.max(0, t / HIT));
      side.crossVectors(hitDir, Y).normalize();
      const gap = age < 0 ? 1.53 + 1.45 * (1 - come ** 1.7) : 1.53 - 1.25 * (1 - Math.exp(-age * 3.2));
      from.copy(hitDir).addScaledVector(side, -0.55 * (1 - come) ** 1.5).normalize();
      theia.position.copy(from).multiplyScalar(gap);
      theia.scale.setScalar(0.53 * (1 - 0.6 * smooth(age, 0.25, 0.9))); // (about as large as Mars: 0.53; it goes under in the Earth)
      theia.rotation.set(0.6 + t * 0.2, 4 + t * 0.3, 0.3);
      theiaU.uT.value = t;
    }
    hitAt.copy(hitDir).multiplyScalar(1.06);
    burst.update(age < 9 ? age : -1, hitAt, 0.62, hitDir, renderer.domElement.height);

    // the Moon, and the rubble that makes it
    moonAt.set(aspect > 1 ? -1.75 : -0.8, aspect > 1 ? 1.0 : 1.52, -0.35) // (on a wide screen it stands to the side)
      .applyAxisAngle(Y, (t - 9) * 0.018); // (it stays in the picture as the eye goes round)
    const form = smooth(t, 7.8, 11.4);
    moon.visible = form > 0.001 && t < DIVE_IN + 1;
    if (t >= DIVE_OUT - 1) moon.visible = true;
    moon.position.copy(moonAt).multiplyScalar(1 + 0.12 * smooth(t, 12, 40)); // (it has moved away ever since)
    moon.rotation.y = 1.2 + t * 0.02;
    moonU.uForm.value = form;
    moonU.uHot.value = 1 - smooth(t, 10.5, 16);
    rocks.visible = age > 0 && t < 11.6;
    if (rocks.visible) {
      for (let i = 0; i < COUNT; i++) {
        const b = bits[i];
        const out = smooth(age, b.lag * 0.4, 1.1 + b.lag); // (from the wound into the ring)
        const a = b.a + age * 0.75 / b.r ** 1.5;
        p.set(Math.cos(a) * b.r, b.high, Math.sin(a) * b.r).applyQuaternion(tilt);
        p.lerpVectors(q.copy(hitAt), p, out);
        if (out < 1) p.setLength(Math.max(p.length(), 1.12)); // (round the Earth, not through it)
        const go = smooth(t, b.join - 1.1, b.join);
        if (go > 0) p.lerp(q.copy(moonAt).addScaledVector(side.set(Math.sin(b.spin * 5), Math.cos(b.spin * 7), Math.sin(b.spin * 3)), 0.19), go);
        dummy.position.copy(p);
        dummy.rotation.set(t * 0.7 + b.spin, t * 0.5 + b.spin, 0);
        dummy.scale.setScalar(go >= 0.999 ? 0 : b.size * smooth(age, 0, 0.3) * (1 - 0.6 * go));
        dummy.updateMatrix();
        rocks.setMatrixAt(i, dummy.matrix);
      }
      rocks.instanceMatrix.needsUpdate = true;
      rockMat.emissiveIntensity = 0.4 + 2.2 * Math.exp(-age * 0.55);
    }

    rainU.uT.value = t;
    rainU.uShow.value = smooth(t, 12.6, 14.2) * (1 - smooth(t, 18.2, 20.2));
    rain.visible = rainU.uShow.value > 0.001;
    rain.rotation.y = t * 0.03;

    const dive = smooth(t, DIVE_IN, DIVE_IN + 1.1) * (1 - smooth(t, DIVE_OUT - 1.1, DIVE_OUT));
    renderer.setRenderTarget(null);
    renderer.clear();
    if (dive < 0.999) renderer.render(world, camera);
    if (dive > 0.001) {
      seaU.uT.value = t;
      seaU.uShow.value = dive;
      renderer.render(under, flat);
    }

    const k = WORD_AT.findIndex(([a, z]) => t >= a && t < z);
    title.canvas.style.opacity = k >= 0 ? Math.max(0, Math.min(1, (t - WORD_AT[k][0]) / 0.7, (WORD_AT[k][1] - t) / 0.9)) : 0;
    title.draw(t, k, k >= 0 ? WORD_AT[k][0] - 100 : 0, k >= 0 ? WORD_AT[k][1] + 1000 : 0);
    const time = tx.times[t < 12 ? 0 : t < 19 ? 1 : t < 26 ? 2 : t < 33 ? 3 : t < 40.5 ? 4 : 5];
    if (timeEl.textContent !== time) timeEl.textContent = time;
    const line = tx.notes[t >= HIT - 1.5 && t < 12 ? 0 : t < 26 ? 1 : t < 33 ? 2 : 3];
    if (note.textContent !== line) note.textContent = line;
    endBox.classList.toggle("st-on", t >= END_AT);
    skip.style.display = t >= END_AT ? "none" : "";
  };

  // (every program is made ready now: made at its first use it stops the picture for a moment)
  renderer.compile(world, camera);
  renderer.compile(under, flat);
  const frame = (now) => {
    if (ended) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (!api.hold) t += dt;
    if (look.id === null) {
      turn(look.vy * dt, look.vp * dt);
      const fade = Math.exp(-dt * 1.8);
      look.vy *= fade;
      look.vp *= fade;
    }
    slow = slow * 0.95 + dt * 0.05;
    if (slow > 1 / 36 && fine > 0.8 && now - changed > 1200) {
      fine *= 0.85;
      changed = now;
      resize();
    }
    draw();
  };
  raf = requestAnimationFrame(frame);

  const end = (then) => {
    if (ended) return;
    ended = true;
    playing = false;
    cancelAnimationFrame(raf);
    removeEventListener("resize", resize);
    document.removeEventListener("keydown", onKey);
    root.classList.add("st-out");
    if (sound) sound.master.gain.setTargetAtTime(0, sound.ac.currentTime, 0.25);
    then?.();
    setTimeout(() => {
      for (const x of trash) x.dispose();
      rocks.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      title.canvas.width = title.canvas.height = 1;
      sound?.ac.close().catch(() => {});
      root.remove();
      style.remove();
    }, 950);
  };
  const onKey = (e) => e.key === "Escape" && end();
  document.addEventListener("keydown", onKey);
  again.addEventListener("click", () => {
    t = 0;
    Object.assign(look, { yaw: 0, pitch: 0, vy: 0, vp: 0 });
    sound?.ac.close().catch(() => {});
    sound = makeSound();
    if (sound && muted) sound.master.gain.value = 0;
  });
  skip.addEventListener("click", () => end());
  next.addEventListener("click", () => end(onNext));
  more.addEventListener("click", () => end(onMore));
}
