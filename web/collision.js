// the great blow, seen close and against the Sun: two molten bodies collide. It is far too heavy to reckon anew every frame, so it is
// worked out once, in small pieces while the scene begins (sky, both bodies with and without the wound, the thrown-out sheet, the dust in
// front); at the blow only these finished layers move, with the flash, the drops and the stones. An artist's picture.
import * as THREE from "three";

const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
// the moment of the blow, and when the picture comes and goes (scene time)
export const BLOW = 17.2;
const FROM = 15.7;
// and from here the picture gives way to the journey again
const GONE = 21.6;
// from here the two are one, and the young Earth moves to the middle and stays to the end
const MERGE = 999; // (the two do not become one here)
const BAKE_VERT = `in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BAKE_FRAG = `precision highp float;
out vec4 o;
uniform vec2 uRes; uniform int uPart; uniform float uWound, uCool;
uniform int uOct, uCorners, uSteps; // (given at run time, so that the compiler does not unroll the loops)
const float uT = 8.0;
float hash(vec3 p){ p = fract(p*0.3183099+vec3(0.1,0.2,0.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float v=0.0,a=0.5; for(int i=0;i<uOct;i++){ v+=a*noise(p); p=p*2.07+4.3; a*=0.5; } return v; }
vec2 cells(vec3 x){ vec3 i=floor(x-0.5); float a=8.0,b=8.0;
  for(int k=0;k<uCorners;k++){
    vec3 g=i+vec3(float(k&1),float((k>>1)&1),float((k>>2)&1)); vec3 r=g+0.1+0.8*vec3(hash(g),hash(g+7.1),hash(g+13.7))-x; float d=dot(r,r);
    if(d<a){b=a;a=d;} else if(d<b) b=d; }
  return sqrt(vec2(a,b)); }
float height(vec3 q){
  float h = fbm(q*3.0)*1.0 + fbm(q*14.0)*0.22;
  vec2 c = cells(q*4.5); h += smoothstep(0.0,0.45,c.x)*0.16 - 0.12*(1.0-smoothstep(0.0,0.3,c.x));
  h += noise(q*40.0)*0.035;
  return h;
}
float sphere(vec3 ro, vec3 rd, vec3 c, float r){ vec3 oc=ro-c; float b=dot(oc,rd), h=b*b-dot(oc,oc)+r*r; if(h<0.0) return -1.0; return -b-sqrt(h); }

const vec3 SUN = normalize(vec3(0.34,0.40,1.0));      // behind the worlds
const vec3 A = vec3(-0.34,-0.30,5.2); const float RA = 1.05;
vec3 Bpos(){ return A + normalize(vec3(0.66,0.72,-0.22))*(RA+0.40); }
const float RB = 0.50;

vec3 sky(vec3 rd){
  vec3 col = vec3(0.004,0.004,0.008);
  float band = exp(-pow((rd.y - rd.x*0.55 + 0.12)/0.22, 2.0));
  float n = fbm(rd*7.0), n2 = fbm(rd*19.0+3.0);
  col += band*vec3(0.16,0.12,0.11)*smoothstep(0.3,0.75,n)*(0.4+n2) ;
  col += vec3(0.11,0.025,0.06)*smoothstep(0.48,0.8,fbm(rd*3.0+9.0));
  col += vec3(0.16,0.06,0.02)*smoothstep(0.45,0.85,fbm(rd*4.0+21.0));
  col *= 1.0 - 0.75*band*smoothstep(0.5,0.68,fbm(rd*11.0+5.0));
  for(int k=0;k<3;k++){ float s=170.0+float(k)*190.0; vec3 p=rd*s, i=floor(p); float h=hash(i);
    if(h>0.985){ float d=length(fract(p)-0.5); col += mix(vec3(1.0,0.8,0.6),vec3(0.75,0.85,1.0),hash(i+3.0)) * smoothstep(0.45,0.0,d) * pow(hash(i+9.0),6.0)*3.0; } }
  return col;
}

vec3 world(vec3 p, vec3 rd, vec3 c, float r, vec3 hit, float seed){
  vec3 N = normalize(p-c);
  float spin = uT*0.015; float cs=cos(spin), sn=sin(spin);
  vec3 q = vec3(cs*N.x+sn*N.z, N.y, cs*N.z-sn*N.x) + seed;
  q += (vec3(noise(q*4.0),noise(q*4.0+7.0),noise(q*4.0+13.0))-0.5)*0.16;
  float h = height(q);
  // relief from the change of height towards the light and across
  vec3 t1 = normalize(cross(N, vec3(0.0,1.0,0.001))), t2 = cross(N,t1);
  float e = 0.006;
  vec3 M = normalize(N - (t1*(height(q+t1*e)-h) + t2*(height(q+t2*e)-h))/e*0.11);
  float sunSide = dot(N,SUN);
  float lit = max(dot(M,SUN),0.0)*smoothstep(-0.15,0.2,sunSide);
  vec3 rock = mix(vec3(0.035,0.027,0.024), vec3(0.20,0.135,0.10), smoothstep(0.35,0.95,fbm(q*5.0)));
  vec3 col = rock * (vec3(1.0,0.82,0.6)*lit*6.0);
  // faint light thrown back from the dust onto the night side
  col += rock * max(dot(M, normalize(vec3(-0.7,0.25,-0.6))),0.0) * vec3(0.55,0.3,0.26) * 1.1;
  // lava: torn seams of uneven width, only where the crust is weak
  float land = fbm(q*2.0+11.0);
  vec3 wq = q + (vec3(fbm(q*6.0),fbm(q*6.0+3.0),fbm(q*6.0+9.0))-0.5)*0.42;
  vec2 v = cells(wq*3.6); float width = 0.015+0.11*pow(noise(q*7.0+2.0),2.0); float seam = 1.0-smoothstep(0.0,width,v.y-v.x);
  vec2 w = cells(wq*12.0); float fine = 1.0-smoothstep(0.0,0.05,w.y-w.x);
  float where = smoothstep(0.54,0.36,land);
  float toHit = length(p-hit);
  float near = exp(-toHit*toHit*3.0)*uWound;
  float glow = smoothstep(0.35,0.7,noise(q*5.0+uT*0.06));
  float heat = seam*(where*(0.3+glow)) + fine*where*glow*0.35 + near*(seam*1.4+fine*0.6) + seam*0.04;
  heat *= 1.0-0.4*uCool;
  col += vec3(0.9,0.12,0.008)*heat*1.5 + vec3(1.0,0.45,0.08)*pow(heat,3.0)*1.1;
  // open seas of lava with dark rafts
  float lake = smoothstep(0.38,0.27,land + 0.07*(noise(q*19.0)-0.5));
  vec3 sq = wq*8.0 + uT*0.02;
  float raft = smoothstep(0.42,0.58,fbm(sq));
  vec3 sea = mix(vec3(1.3,0.28,0.02), vec3(0.09,0.012,0.004), raft) + vec3(1.2,0.7,0.2)*pow(1.0-abs(noise(sq*2.5)*2.0-1.0),8.0)*(1.0-raft);
  col = mix(col, sea, lake*(0.95-0.3*uCool));
  // the wound: white hot where they meet, and the wave running out from it
  float ragged = toHit*(0.75+0.55*noise(q*9.0));
  if(uWound>0.5){ col += vec3(2.8,1.5,0.6)*exp(-ragged*ragged*30.0) + vec3(1.5,0.45,0.06)*exp(-ragged*ragged*4.5)*(0.4+fbm(q*13.0)); }
  if(uWound>0.5){ col += vec3(1.4,0.55,0.12)*exp(-pow((ragged-0.62-0.03*sin(uT*0.4))/0.035,2.0))*0.8; }
  // the sunlit edge
  float edge = 1.0-max(dot(N,-rd),0.0);
  col += vec3(1.0,0.5,0.2)*pow(edge,4.0)*smoothstep(-0.35,0.45,sunSide)*2.6;
  return col;
}

// the thin hot air round a world: brightest where the Sun stands behind it
vec3 halo(vec3 ro, vec3 rd, vec3 c, float r, float tHit){
  float t = dot(c-ro, rd); vec3 q = ro+rd*t; float d = length(q-c)-r;
  if(d<0.0 || (tHit>0.0 && tHit<t)) return vec3(0.0);
  float towards = max(dot(normalize(q-c), normalize(SUN - rd*dot(SUN,rd))),0.0);
  float fwd = pow(max(dot(rd,SUN),0.0),6.0);
  return (vec3(1.0,0.42,0.14)*exp(-d/0.035) + vec3(0.7,0.2,0.12)*exp(-d/0.16)*0.35) * (0.12 + 2.4*pow(towards,3.0)*(0.3+fwd));
}

// the sheet of molten rock thrown out sideways from the blow
vec4 splash(vec3 ro, vec3 rd, float tMax, vec3 hit, vec3 axis){
  vec3 oc = ro-hit; float b=dot(oc,rd), h=b*b-dot(oc,oc)+1.9*1.9; if(h<0.0) return vec4(0,0,0,1);
  float t0=max(-b-sqrt(h),0.0), t1=-b+sqrt(h); if(tMax>0.0) t1=min(t1,tMax);
  vec3 col=vec3(0.0); float T=1.0; float dt=(t1-t0)/float(uSteps); if(dt<=0.0) return vec4(0,0,0,1);
  float t=t0+dt*hash(vec3(gl_FragCoord.xy,1.0));
  vec3 e1=normalize(cross(axis,vec3(0,0,1))), e2=cross(axis,e1);
  for(int i=0;i<uSteps;i++){
    vec3 p=ro+rd*t-hit; float up=dot(p,axis); vec3 rp=p-axis*up; float r=length(rp);
    float ang = atan(dot(rp,e2),dot(rp,e1));
    vec3 ring = vec3(cos(ang),sin(ang),0.0);
    float tongues = fbm(ring*5.0 + vec3(0,0,r*2.2-uT*0.16));
    float fineT = noise(ring*17.0 + vec3(0,0,r*6.0-uT*0.4));
    float lift = r*r*0.22;
    float thick = 0.05+0.2*r;
    float d = exp(-pow((up-lift)/thick,2.0)) * smoothstep(0.08,0.25,r) * (1.0-smoothstep(tongues*2.4-0.35, tongues*2.4, r));
    d *= smoothstep(0.50,0.68,tongues*0.45+fineT*0.3+0.55*fbm(p*11.0-axis*uT*0.05)-0.14);
    if(d>0.005){
      float k = d*dt*30.0;
      vec3 c = mix(vec3(3.0,1.7,0.6), vec3(1.0,0.22,0.02), smoothstep(0.1,0.6,r)); c = mix(c, vec3(0.22,0.035,0.012), smoothstep(0.55,1.2,r)); c *= 0.35+1.3*smoothstep(0.35,0.75,noise(p*23.0));
      col += T*c*(1.0-exp(-k));
      T *= exp(-k*0.9);
    }
    t+=dt;
  }
  return vec4(col,T);
}


// how much of a pixel a world covers (soft edge)
float cover(vec3 rd, vec3 c, float r){ float d = length(c - rd*dot(c,rd)) - r; float px = 1.0/uRes.y*0.86*c.z; return 1.0 - smoothstep(-px, px, d); }
vec3 film(vec3 col){ col = (col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14); return pow(clamp(col,0.0,1.0), vec3(1.0/2.2)); }
// one layer at a time, with its cover in alpha (colour already multiplied by it)
void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5*uRes)/uRes.y * (uPart==3 ? 1.7 : uPart==5 ? 1.6 : 1.0);
  vec3 ro = vec3(0.0), rd = normalize(vec3(uv*0.86, 1.0));
  vec3 B = Bpos(); vec3 axis = normalize(B-A); vec3 hit = A + axis*(RA+0.02);
  float grain = (hash(vec3(gl_FragCoord.xy, 3.0))-0.5)*0.022;
  if(uPart==0){
    vec3 col = sky(rd);
    float s = max(dot(rd,SUN),0.0);
    col += vec3(1.0,0.93,0.8)*pow(s,9000.0)*14.0 + vec3(1.0,0.66,0.3)*pow(s,700.0)*1.3 + vec3(0.9,0.36,0.14)*pow(s,40.0)*0.25;
    vec2 sp = SUN.xy/SUN.z/0.86, dv = uv-sp;
    col += vec3(1.0,0.62,0.32)*(pow(s,120.0)*0.3 + exp(-abs(dv.y)*130.0)*exp(-abs(dv.x)*5.0)*0.35);
    o = vec4(film(col)*(1.0-0.35*dot(uv,uv)) + grain, 1.0);
  } else if(uPart<=2 || uPart==5){
    // one call for all three bodies: each further call would make the program far slower to compile
    bool big = uPart==1, young = uPart==5;
    vec3 c = young ? vec3(0.0,0.0,A.z) : (big ? A : B); float r = (big || young) ? RA : RB;
    float a = cover(rd,c,r);
    float b = dot(c,rd), h = b*b - dot(c,c) + r*r;
    float t = b - sqrt(max(h,0.0));
    vec3 col = vec3(0.0);
    if(a>0.0){
      vec3 p = h>0.0 ? rd*t : c + normalize(rd*b - c)*r;
      col = film(world(p, rd, c, r, young ? vec3(0.0,0.0,-50.0) : hit, (big || young) ? 0.0 : 5.7))*(young ? 1.0 : 1.0-0.3*dot(uv,uv)) + grain;
    }
    float out_ = length(c - rd*dot(c,rd)) - r;
    vec3 air = film(halo(ro,rd,c,r,h>0.0?t:-1.0)*(young ? 0.75*(1.0-smoothstep(0.12,0.34,out_)) : 1.0));
    o = vec4(col*a + air*(1.0-a), a);
  } else if(uPart==3){
    float ta = sphere(ro,rd,A,RA), tb = sphere(ro,rd,B,RB), t = -1.0;
    if(ta>0.0) t=ta; if(tb>0.0 && (t<0.0||tb<t)) t=tb;
    vec4 s = splash(ro,rd,t,hit,axis);
    vec2 rim = abs(gl_FragCoord.xy/uRes-0.5)*2.0;
    float soft = 1.0-smoothstep(0.8,1.0,max(rim.x,rim.y));
    float a = (1.0-s.a)*soft;
    o = vec4(film(s.rgb/max(a,1e-3))*a, a);
  } else {
    float f = fbm(vec3(uv*3.4, 2.0)) + 0.35*fbm(vec3(uv*9.0,5.0));
    float m = smoothstep(0.55,0.9, f + smoothstep(-0.12,-0.52,uv.y)*0.55 - 0.12);
    vec3 dust = mix(vec3(0.20,0.055,0.045), vec3(0.018,0.008,0.012), smoothstep(0.2,0.9,m));
    float a = m*smoothstep(-0.02,-0.30,uv.y)*0.93;
    o = vec4(film(dust*1.3)*a, a);
  }
}
`;
// a finished layer laid on the screen: moved (uOff), grown about a point (uPivot, uScale)
const LAY_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const LAY_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform vec2 uPivot, uOff;
  uniform float uScale, uShow, uAspect, uBright, uWide;
  void main(){
    vec2 p = vec2((vUv.x-0.5)*uAspect, vUv.y-0.5);
    vec2 q = (p - uOff - uPivot)/uScale + uPivot;
    q /= uWide;
    vec2 at = vec2(q.x/uAspect+0.5, q.y+0.5);
    vec4 c = texture2D(uMap, at) * step(0.0,at.x)*step(at.x,1.0)*step(0.0,at.y)*step(at.y,1.0);
    gl_FragColor = vec4(c.rgb*uBright, c.a) * uShow;
  }`;
const FLASH_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform vec2 uPivot;
  uniform float uShow, uAspect, uWhite;
  void main(){
    vec2 p = vec2((vUv.x-0.5)*uAspect, vUv.y-0.5);
    float d = length(p-uPivot);
    vec3 col = vec3(1.0,0.72,0.42)*(exp(-d*d*90.0)*1.1 + exp(-d*7.0)*0.45)*uShow;
    col += vec3(1.0,0.85,0.65)*uWhite*(0.35+0.65*exp(-d*2.5));
    gl_FragColor = vec4(col, 0.0);
  }`;
// drops flung from the wound, as streaks
const DROP_VERT = `
  uniform float uAge, uAspect, uShow, uZoom;
  uniform vec2 uPivot;
  attribute vec4 aSeed; // angle, speed, lag, which end
  varying vec3 vC;
  void main(){
    float age = max(uAge - aSeed.z - aSeed.w*0.09, 0.0);
    float far = aSeed.y * (1.0 - exp(-age*0.75));
    vec2 d = vec2(cos(aSeed.x), sin(aSeed.x)*0.7);
    d = mat2(0.74,-0.67,0.67,0.74) * d; // (the sheet lies across the line of the blow)
    vec2 p = uPivot + (d*far + vec2(0.0,-0.006*age*age)) * uZoom;
    float fade = step(0.001, uAge - aSeed.z) * (1.0 - smoothstep(1.6, 4.2, age)) * uShow;
    vC = mix(vec3(1.0,0.82,0.42), vec3(0.9,0.2,0.02), clamp(age*0.5,0.0,1.0)) * fade * (1.0 - aSeed.w);
    gl_Position = vec4(p.x*2.0/uAspect, p.y*2.0, 0.0, 1.0);
  }`;
const DROP_FRAG = `precision highp float; varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 0.0); }`;
// dark stones in front, rimmed with light from the blow
const STONE_VERT = `
  uniform float uAge, uAspect, uPix, uZoom;
  uniform vec2 uPivot;
  attribute vec4 aSeed; // x, y, size, turn
  varying vec3 vS;
  void main(){
    vec2 p = aSeed.xy * uZoom;
    vec2 away = p - uPivot;
    p += normalize(away) * (0.05 * max(uAge,0.0) * (0.4 + aSeed.w)) / (1.0 + length(away)*2.0);
    vS = vec3(normalize(uPivot - p), aSeed.w);
    gl_PointSize = aSeed.z * uPix * uZoom;
    gl_Position = vec4(p.x*2.0/uAspect, p.y*2.0, 0.0, 1.0);
  }`;
const STONE_FRAG = `
  precision highp float;
  varying vec3 vS;
  uniform float uShow, uLit;
  void main(){
    vec2 d = (gl_PointCoord - 0.5)*2.0; d.y = -d.y;
    float a = atan(d.y,d.x) + vS.z*6.2832;
    float edge = 0.7 + 0.14*sin(a*3.0+vS.z*40.0) + 0.09*sin(a*7.0+vS.z*90.0) + 0.05*sin(a*13.0);
    float l = length(d*vec2(1.0,1.25));
    float cover = (1.0 - smoothstep(edge-0.22, edge, l)) * uShow * 0.9;
    float rim = pow(max(dot(d/max(length(d),1e-4), vS.xy),0.0),2.0) * smoothstep(edge*0.45, edge, l);
    float grit = fract(sin(dot(floor(d*7.0)+vS.z, vec2(12.9,78.2)))*43758.5);
    vec3 col = vec3(0.13,0.065,0.04)*(0.55+grit*0.7)*(1.0-0.5*l) + vec3(1.0,0.45,0.12)*rim*(0.55+0.65*uLit) + vec3(0.25,0.08,0.02)*uLit*0.5;
    gl_FragColor = vec4(col*cover, cover);
  }`;

const ORBIT_VERT = `
  uniform float uTime, uAspect, uPix, uRad;
  uniform vec2 uPivot;
  attribute vec4 aSeed; // angle, distance, size, turn
  varying vec3 vS;
  void main(){
    float a = aSeed.x + uTime * 0.11 / pow(aSeed.y, 1.5);
    vec2 d = vec2(cos(a)*aSeed.y, sin(a)*aSeed.y*0.24 + (aSeed.w-0.5)*0.12) * uRad;
    d = mat2(0.95,0.31,-0.31,0.95) * d;
    vec2 p = uPivot + d;
    float hidden = step(0.0, sin(a)) * step(length(d), uRad*1.01);
    vS = vec3(normalize(vec2(0.6,0.8)), aSeed.w);
    gl_PointSize = aSeed.z * uPix * (1.0 - 0.3*sin(a)) * (1.0 - hidden);
    gl_Position = hidden > 0.5 ? vec4(2.0,2.0,0.0,1.0) : vec4(p.x*2.0/uAspect, p.y*2.0, 0.0, 1.0);
  }`;

export function makeCollision(renderer, phone) {
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = keep(new THREE.PlaneGeometry(2, 2));
  const over = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

  const bake = keep(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: BAKE_VERT, fragmentShader: BAKE_FRAG, uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uPart: { value: 0 }, uWound: { value: 0 }, uCool: { value: 0 }, uOct: { value: 5 }, uCorners: { value: 8 }, uSteps: { value: 48 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending }));
  const bakeScene = new THREE.Scene();
  const bakeQuad = new THREE.Mesh(quadGeo, bake);
  bakeQuad.frustumCulled = false;
  bakeScene.add(bakeQuad);

  // the layers: which part, with the wound or without
  const PARTS = [[0, 0], [1, 0], [1, 1], [2, 0], [2, 1], [3, 1], [4, 0], [5, 0]];
  const size = new THREE.Vector2();
  renderer.getSize(size);
  const k = Math.min(window.devicePixelRatio || 1, phone ? 1.1 : 1.4);
  const W = Math.max(2, Math.round(size.x * k)), Hh = Math.max(2, Math.round(size.y * k));
  const layers = PARTS.map(() => keep(new THREE.WebGLRenderTarget(W, Hh, { depthBuffer: false })));
  const COLS = 4, ROWS = 24;
  let part = 0, tile = 0, asked = false, compiled = false;
  const step = () => {
    if (part >= PARTS.length) return;
    const t = layers[part];
    bake.uniforms.uPart.value = PARTS[part][0];
    bake.uniforms.uWound.value = PARTS[part][1];
    bake.uniforms.uCool.value = PARTS[part][0] === 5 ? 1 : 0;
    bake.uniforms.uRes.value.set(W, Hh);
    const x = tile % COLS, y = Math.floor(tile / COLS);
    t.scissorTest = true;
    t.scissor.set(Math.floor((x * W) / COLS), Math.floor((y * Hh) / ROWS), Math.ceil(W / COLS) + 1, Math.ceil(Hh / ROWS) + 1);
    renderer.setRenderTarget(t);
    renderer.render(bakeScene, flat);
    renderer.setRenderTarget(null);
    if (++tile >= COLS * ROWS) (tile = 0), part++;
  };

  // what is shown
  const scene = new THREE.Scene();
  let order = 0;
  const add = (o) => {
    o.frustumCulled = false;
    o.renderOrder = order++;
    scene.add(o);
    return o;
  };
  const aspect = { value: 1 };
  const lay = (i) => {
    const u = { uMap: { value: layers[i].texture }, uPivot: { value: new THREE.Vector2() }, uOff: { value: new THREE.Vector2() }, uScale: { value: 1 }, uShow: { value: 0 }, uAspect: aspect, uBright: { value: 1 }, uWide: { value: 1 } };
    add(new THREE.Mesh(quadGeo, keep(new THREE.ShaderMaterial({ vertexShader: LAY_VERT, fragmentShader: LAY_FRAG, uniforms: u, ...over }))));
    return u;
  };
  const skyU = lay(0), bigU = lay(1), bigHurtU = lay(2), smallU = lay(3), smallHurtU = lay(4), sheetU = lay(5);
  sheetU.uWide.value = 1.7;
  const earthU = lay(7);
  earthU.uWide.value = 1.6;
  const flashU = { uPivot: { value: new THREE.Vector2() }, uShow: { value: 0 }, uAspect: aspect, uWhite: { value: 0 } };
  add(new THREE.Mesh(quadGeo, keep(new THREE.ShaderMaterial({ vertexShader: LAY_VERT, fragmentShader: FLASH_FRAG, uniforms: flashU, ...over }))));
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const age = { value: -1 }, zoom = { value: 1 }, pivot = { value: new THREE.Vector2() };
  const dropU = { uAge: age, uAspect: aspect, uShow: { value: 0 }, uPivot: pivot, uZoom: zoom };
  {
    const n = phone ? 700 : 1100, s = new Float32Array(n * 8), geo = keep(new THREE.BufferGeometry());
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.2832, v = 0.08 + 0.75 * rnd() ** 1.8, lag = rnd() ** 2 * 1.6;
      s.set([a, v, lag, 0, a, v, lag, 1], i * 8);
    }
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(s, 4));
    add(new THREE.LineSegments(geo, keep(new THREE.ShaderMaterial({ vertexShader: DROP_VERT, fragmentShader: DROP_FRAG, uniforms: dropU, ...over }))));
  }
  const orbitU = { uTime: { value: 0 }, uAspect: aspect, uPix: { value: 800 }, uRad: { value: 0.2 }, uPivot: { value: new THREE.Vector2() }, uShow: { value: 0 }, uLit: { value: 0.5 } };
  {
    const n = phone ? 200 : 300, s = new Float32Array(n * 4), geo = keep(new THREE.BufferGeometry());
    for (let i = 0; i < n; i++) s.set([rnd() * 6.2832, 1.18 + 0.75 * rnd() ** 1.4, 0.003 + 0.014 * rnd() ** 4, rnd()], i * 4);
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(s, 4));
    add(new THREE.Points(geo, keep(new THREE.ShaderMaterial({ vertexShader: ORBIT_VERT, fragmentShader: STONE_FRAG, uniforms: orbitU, ...over }))));
  }
  const dustU = lay(6);
  const stoneU = { uAge: age, uAspect: aspect, uPix: { value: 800 }, uZoom: zoom, uPivot: pivot, uShow: { value: 0 }, uLit: { value: 0 } };
  {
    const n = 30, s = new Float32Array(n * 4), geo = keep(new THREE.BufferGeometry());
    for (let i = 0; i < n; i++) s.set([(rnd() - 0.5) * 0.62, (rnd() - 0.5) * 0.95, 0.006 + 0.03 * rnd() ** 3, rnd()], i * 4);
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(s, 4));
    add(new THREE.Points(geo, keep(new THREE.ShaderMaterial({ vertexShader: STONE_VERT, fragmentShader: STONE_FRAG, uniforms: stoneU, ...over }))));
  }

  // where things stand in the picture (as the shader sees them)
  const onScreen = (x, y, z) => new THREE.Vector2(x / z / 0.86, y / z / 0.86);
  const axis = new THREE.Vector3(0.66, 0.72, -0.22).normalize(), A = new THREE.Vector3(-0.34, -0.3, 5.2);
  const B = A.clone().addScaledVector(axis, 1.45), hit = A.clone().addScaledVector(axis, 1.07);
  const atA = onScreen(A.x, A.y, A.z), atB = onScreen(B.x, B.y, B.z), atHit = onScreen(hit.x, hit.y, hit.z);
  const way = atB.clone().sub(atA).normalize();
  const place = (u, about, scale, off, show) => {
    u.uPivot.value.copy(about);
    u.uScale.value = scale;
    u.uOff.value.copy(off);
    u.uShow.value = show;
  };
  const RA_SEEN = 1.05 / 5.2 / 0.86; // the big body's radius in the picture
  const none = new THREE.Vector2(), off = new THREE.Vector2(), v = new THREE.Vector2();

  return {
    scene,
    get ready() {
      return part >= PARTS.length;
    },
    get left() {
      return part >= PARTS.length ? 0 : (PARTS.length - part) * COLS * ROWS - tile;
    },
    // a few pieces of the finished picture each frame (more when nothing else is heavy)
    work(many) {
      if (!asked) {
        asked = true;
        // (where the driver can, this runs beside the scene; a freeze of many seconds otherwise)
        renderer.setRenderTarget(layers[0]);
        renderer.compileAsync(bakeScene, flat).then(() => (compiled = true));
        renderer.setRenderTarget(null);
      }
      if (!compiled) return;
      for (let i = 0; i < many; i++) step();
    },
    // how much of the screen the blow takes at the second t
    alpha: (t) => (part >= PARTS.length ? smooth(t, FROM, FROM + 0.8) * (1 - smooth(t, GONE - 1.2, GONE)) : 0),
    draw(t, screenAspect) {
      const show = this.alpha(t);
      if (show <= 0) return;
      aspect.value = screenAspect;
      const since = t - BLOW;
      // the camera creeps closer; the blow shakes it
      const creep = 1.0 + 0.1 * smooth(t, FROM, 26);
      const shake = since > 0 && since < 1.2 ? Math.sin(since * 30) * Math.exp(-since * 4) * 0.012 : 0;
      const wide = Math.min(1, screenAspect / 0.52); // (on a narrower picture everything a little smaller)
      const z = creep * (0.9 + 0.1 * wide);
      zoom.value = z;
      v.set(shake, shake * 0.6);
      place(skyU, none, 1.035 + 0.04 * smooth(t, FROM, 26), v, show); // (a little larger than the screen: no edge when it shakes)
      // the small one comes in fast, ever faster, and sinks a little into the other
      const come = Math.min(1, Math.max(0, (t - FROM) / (BLOW - FROM)));
      const far = 0.42 * (1 - come ** 1.7) - 0.02 * smooth(since, 0, 2.5);
      off.copy(way).multiplyScalar(far * z).add(v);
      const hurt = smooth(since, -0.05, 0.25);
      place(bigU, none, z, v, show);
      place(bigHurtU, none, z, v, show * hurt);
      place(smallU, none, z, off, show);
      place(smallHurtU, none, z, off, show * hurt);
      // the sheet bursts out of the wound and goes on spreading
      pivot.value.copy(atHit).multiplyScalar(z).add(v);
      const grow = since > 0 ? 0.18 + 0.82 * (1 - Math.exp(-since * 1.7)) + 0.07 * since : 0.01;
      sheetU.uPivot.value.copy(atHit);
      sheetU.uScale.value = grow * z;
      sheetU.uOff.value.copy(pivot.value).sub(atHit);
      sheetU.uShow.value = show * smooth(since, 0, 0.12);
      sheetU.uBright.value = 1 + 0.6 * Math.exp(-Math.max(since, 0) * 2);
      flashU.uPivot.value.copy(pivot.value);
      flashU.uShow.value = show * (since > 0 ? 0.35 + 1.4 * Math.exp(-since * 2.2) : 0);
      flashU.uWhite.value = since > 0 && since < 0.9 ? show * 0.85 * Math.exp(-since * 6) * smooth(since, 0, 0.05) : 0;
      age.value = since;
      dropU.uShow.value = show;
      place(dustU, none, 1.0 + 0.16 * smooth(t, FROM, 26), v, show);
      stoneU.uShow.value = show;
      stoneU.uLit.value = since > 0 ? Math.exp(-since * 0.5) : 0;
      stoneU.uPix.value = renderer.domElement.height;
      // the two have become one: the sheet and the small one fade into the glow, the Earth takes over and moves to the middle
      const one = smooth(t, MERGE, MERGE + 1.1);
      const move = smooth(t, MERGE + 0.4, MERGE + 4.0);
      const centre = v.clone().add(atA.clone().multiplyScalar(z));
      const end = new THREE.Vector2(0, 0.07);
      centre.lerp(end, move);
      const grown = z + (Math.min(0.76, 1.5 * screenAspect) - 0.05 * smooth(t, 23, 40) - z) * move;
      place(earthU, none, grown, centre, show * one);
      for (const u of [smallU, smallHurtU]) u.uShow.value *= 1 - one;
      for (const u of [bigU, bigHurtU]) {
        u.uScale.value = grown;
        u.uOff.value.copy(centre).addScaledVector(atA, -grown);
        u.uShow.value *= 1 - smooth(t, MERGE + 0.6, MERGE + 1.3);
      }
      sheetU.uShow.value *= 1 - smooth(t, MERGE, MERGE + 1.8);
      flashU.uPivot.value.lerp(centre, one);
      flashU.uShow.value *= 1 - 0.85 * smooth(t, MERGE, MERGE + 2.5);
      flashU.uShow.value += show * 0.5 * Math.exp(-Math.pow((t - MERGE - 0.6) / 0.6, 2));
      dropU.uShow.value *= 1 - one;
      stoneU.uShow.value *= 1 - 0.6 * move;
      orbitU.uShow.value = show * smooth(t, MERGE + 0.8, MERGE + 3);
      orbitU.uTime.value = t;
      orbitU.uPivot.value.copy(centre);
      orbitU.uRad.value = (grown * RA_SEEN);
      orbitU.uPix.value = renderer.domElement.height;
      renderer.render(scene, flat);
    },
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
