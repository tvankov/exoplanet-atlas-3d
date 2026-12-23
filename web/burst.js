// an explosion of rock as the eye would take it: a short white flash, rolling tongues of fire that cool to deep red, thick dark smoke that
// swells and hangs on, and glowing splinters. All of soft billows worked out in the shader; no pictures. An artist's picture: in the airless
// room of space there is no fire like on Earth, but melted rock glows and dust clouds spread.
import * as THREE from "three";

const VERT = `
  uniform float uAge, uR, uPix, uLong;
  uniform vec3 uAt, uAxis;
  attribute vec4 aSeed; // two for the direction, speed, chance
  attribute float aKind; // 0 flash, 1 fire, 2 smoke, 3 splinter
  varying float vKind, vLife, vTurn, vSeed;
  void main(){
    float z = aSeed.x*2.0 - 1.0, a = aSeed.y*6.2831853;
    vec3 d = vec3(sqrt(1.0-z*z)*cos(a), sqrt(1.0-z*z)*sin(a), z);
    d = normalize(d + uAxis*(1.0 + 0.6*step(1.5, aKind))*max(0.0, 0.7 - dot(d, uAxis)));   // (thrown away from what was struck)
    float smoke = step(1.5, aKind)*step(aKind, 2.5), spark = step(2.5, aKind), fire = step(0.5, aKind)*step(aKind, 1.5);
    float lag = fract(aSeed.w*7.31)*(fire*0.45 + smoke*mix(0.6, uLong*0.45, fract(aSeed.w*3.7)) + spark*0.3);
    float age = uAge - lag;
    float span = fire*(0.8 + 0.7*aSeed.w) + smoke*uLong*(0.55 + 0.45*aSeed.w) + spark*(0.9 + 1.4*aSeed.w) + step(aKind, 0.5)*0.5;
    float life = age/span;
    float on = step(0.0, age)*step(life, 1.0);
    float reach = fire*(0.25 + 0.85*aSeed.z) + smoke*(0.35 + 1.25*aSeed.z) + spark*(0.8 + 2.2*aSeed.z);
    float go = reach*(1.0 - exp(-max(age,0.0)*(fire*3.2 + smoke*1.7 + spark*2.2))) + max(age,0.0)*(smoke*0.09 + spark*0.12)*aSeed.z;
    vec3 p = uAt + d*go*uR;
    float size = step(aKind, 0.5)*(1.6 + 2.0*life)
      + fire*(0.22 + 0.55*sqrt(max(life,0.0)))*(0.6 + 0.8*fract(aSeed.w*5.1))
      + smoke*(0.34 + 1.15*sqrt(max(life,0.0)))*(0.6 + 0.8*fract(aSeed.w*5.1))
      + spark*(0.025 + 0.04*fract(aSeed.w*9.7));
    vKind = aKind; vLife = life; vSeed = aSeed.w*57.0;
    vTurn = aSeed.y*6.28 + age*(aSeed.z - 0.5)*1.2;
    vec4 mv = viewMatrix*vec4(p,1.0);
    gl_PointSize = on*min(size*uR*uPix*1.37/max(-mv.z, 0.01), uPix*0.5);
    gl_Position = on > 0.5 ? projectionMatrix*mv : vec4(2.0,2.0,2.0,1.0);
  }`;
const FRAG = `
  precision highp float;
  varying float vKind, vLife, vTurn, vSeed;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 x){ vec2 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ return noise(p)*0.5 + noise(p*2.1+3.7)*0.27 + noise(p*4.3+9.1)*0.15 + noise(p*8.9)*0.08; }
  void main(){
    vec2 q = (gl_PointCoord - 0.5)*2.0;
    float d = length(q);
    if(d > 1.0) discard;
    if(vKind < 0.5){ float f = exp(-d*d*9.0)*pow(1.0-vLife, 2.0); gl_FragColor = vec4(vec3(1.6,1.35,1.0)*f, 0.0); return; }
    if(vKind > 2.5){ float f = (1.0 - smoothstep(0.3, 1.0, d))*(1.0 - smoothstep(0.55, 1.0, vLife)); gl_FragColor = vec4(mix(vec3(1.4,0.85,0.35), vec3(0.8,0.16,0.01), vLife)*f, 0.0); return; }
    float c = cos(vTurn), s = sin(vTurn);
    vec2 r = mat2(c,s,-s,c)*q;
    float n = fbm(r*2.4 + vSeed + vLife*1.3);
    float body = smoothstep(1.0, 0.25, d + (0.5 - n)*1.25) * smoothstep(1.0, 0.75, d);
    if(vKind < 1.5){
      // fire: white-yellow at its heart when young, then orange, then a deep red that goes out
      float heat = (n*1.5 - d*0.55 + 0.35)*(1.0 - vLife*0.9);
      vec3 col = mix(vec3(0.16,0.008,0.0), vec3(0.85,0.12,0.0), smoothstep(0.05,0.35,heat));
      col = mix(col, vec3(1.0,0.45,0.02), smoothstep(0.32,0.62,heat));
      col = mix(col, vec3(1.1,0.95,0.55), smoothstep(0.62,0.95,heat));
      float a = body*(1.0 - smoothstep(0.6, 1.0, vLife));
      gl_FragColor = vec4(col*a*0.85, a*0.55);
    } else {
      // smoke: dark and thick, lit from below by the fire while it is young, with lighter tops
      float a = body*smoothstep(0.0, 0.12, vLife)*(1.0 - smoothstep(0.5, 1.0, vLife))*0.7;
      float light = smoothstep(0.35, 0.8, fbm(r*2.4 + vSeed + vLife*1.3 + vec2(0.0,0.16)) - n*0.4 + 0.2);
      vec3 col = mix(vec3(0.085,0.065,0.058), vec3(0.46,0.35,0.28), light);
      col += vec3(0.85,0.24,0.02)*(1.0 - smoothstep(0.0, 0.4, vLife))*smoothstep(0.45,0.75,n);
      gl_FragColor = vec4(col*a, a);
    }
  }`;

export function makeBurst({ fire, smoke, sparks, long = 4 }, seed = 5) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // (drawn in this order: the smoke lies behind, the fire over it, then splinters and flash)
  const kinds = [...Array(smoke).fill(2), ...Array(fire).fill(1), ...Array(sparks).fill(3), 0];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(kinds.length * 3), 3));
  geo.setAttribute("aSeed", new THREE.Float32BufferAttribute(kinds.flatMap(() => [rnd(), rnd(), rnd(), rnd()]), 4));
  geo.setAttribute("aKind", new THREE.Float32BufferAttribute(kinds, 1));
  const uniforms = { uAge: { value: -1 }, uR: { value: 0.1 }, uPix: { value: 800 }, uLong: { value: long }, uAt: { value: new THREE.Vector3() }, uAxis: { value: new THREE.Vector3(0, 1, 0) } };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 9;
  points.visible = false;
  return {
    points,
    // age: seconds since it went off; at: where; R: its measure; axis: the side it is thrown to; pix: height of the picture
    update(age, at, R, axis, pix) {
      points.visible = age > 0 && age < long * 1.6;
      if (!points.visible) return;
      uniforms.uAge.value = age;
      uniforms.uAt.value.copy(at);
      uniforms.uR.value = R;
      uniforms.uAxis.value.copy(axis);
      uniforms.uPix.value = pix;
    },
    dispose: () => (geo.dispose(), mat.dispose()),
  };
}
