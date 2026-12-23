// two worlds of the scene seen close, as real globes lit by its Sun: the young Jupiter, struck by a great body, and at the end the young
// molten Earth. Their surfaces are far too rich to reckon anew every frame, so they are worked out once, as maps of the whole globe, in
// small pieces while the scene begins; so is the ragged sheet that the blow throws out. Glow, drops, stones and the ring of rubble are
// laid over the picture where the worlds stand in it. An artist's picture: that Jupiter was once struck so is a hypothesis
// (Liu et al., Nature 2019), and others doubt it.
import * as THREE from "three";

const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
// Jupiter: its globe takes the place of the gathering gas; the body comes, and strikes
export const BLOW = 17.2;
const JUP = 12.0, COMES = 14.6;
// the Earth becomes a globe while the camera is still at Saturn
const EARTH = 27.0;
const BAKE_VERT = `in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`;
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
// cloud torn out and thrown in rays all round the blow
const SPRAY_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform vec2 uPivot;
  uniform float uShow, uAspect, uRad, uSince;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  void main(){
    if(uShow<=0.0) discard;
    vec2 p = vec2((vUv.x-0.5)*uAspect, vUv.y-0.5) - uPivot;
    float r = length(p)/uRad;
    float reach = 0.35 + 1.5*(1.0-exp(-uSince*0.75)) + 0.1*uSince;
    if(r>reach*1.3 || r<0.05) discard;
    float a = atan(p.y,p.x);
    vec2 ring = vec2(cos(a), sin(a));
    float ray = noise(ring*5.0+3.0)*0.7 + noise(ring*14.0)*0.3;
    float u = r/reach;
    float lump = noise(p/uRad*7.0 - ring*uSince*1.2)*0.55 + noise(p/uRad*19.0 - ring*uSince*2.4)*0.45;
    float d = smoothstep(0.46,0.72, ray*0.4+lump*0.68) * smoothstep(0.34,0.62,u) * (1.0-smoothstep(0.55,1.0+0.3*ray,u));
    float alpha = d*uShow;
    vec3 col = mix(vec3(0.62,0.42,0.26), vec3(0.16,0.10,0.07), smoothstep(0.2,0.85,u));
    col += vec3(1.0,0.55,0.15)*(1.0-smoothstep(0.1,0.55,u))*exp(-uSince*0.6);
    col *= 0.6+0.8*noise(p/uRad*30.0);
    gl_FragColor = vec4(col*alpha, alpha*0.85);
  }`;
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
const BAKE_FRAG = `
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform int uPart;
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


void main(){
  if(uPart==3){
    // the young Jupiter: bands of cloud drawn into each other, storms turning in them; warm, and still glowing from within
    vec2 m = gl_FragCoord.xy/uRes;
    float lon = (m.x-0.5)*6.2831853, lat = (m.y-0.5)*3.1415927;
    vec3 q = vec3(cos(lat)*sin(lon), sin(lat), cos(lat)*cos(lon));
    float swirl = 0.0;
    for(int i=0;i<uCorners;i++){
      float fi = float(i);
      vec3 c = normalize(vec3(hash(vec3(fi,2,5))-0.5, (hash(vec3(fi,7,1))-0.5)*0.75, hash(vec3(fi,4,9))-0.5));
      float size = 0.07 + 0.2*pow(hash(vec3(fi,8,3)),3.0);
      float d = length(q-c)/size;
      if(d<2.0){
        float a = 3.6*exp(-d*d*1.3)*(hash(vec3(fi,1,1))<0.5?-1.0:1.0), cs = cos(a), sn = sin(a);
        q = normalize(q*cs + cross(c,q)*sn + c*dot(c,q)*(1.0-cs));
        swirl += exp(-d*d*2.2);
      }
    }
    vec3 warp = vec3(fbm(q*4.0), fbm(q*4.0+5.0), fbm(q*4.0+11.0))-0.5;
    vec3 w = q + warp*vec3(0.5,0.12,0.5);
    float y = w.y + (fbm(w*vec3(3.0,14.0,3.0))-0.5)*0.16 + (fbm(w*vec3(9.0,30.0,9.0)+warp*3.0)-0.5)*0.05;
    float band = sin(y*19.0)*0.55 + sin(y*41.0+1.7)*0.3 + sin(y*7.0+0.6)*0.35;
    vec3 col = mix(vec3(0.20,0.075,0.035), vec3(0.62,0.36,0.18), smoothstep(-0.7,0.1,band));
    col = mix(col, vec3(0.93,0.78,0.55), smoothstep(0.15,0.85,band));
    col = mix(col, vec3(0.36,0.11,0.05), smoothstep(0.45,0.8,fbm(w*vec3(5.0,17.0,5.0)+3.0))*0.6);
    col *= 0.72 + 0.56*fbm(w*vec3(13.0,44.0,13.0));
    col = mix(col, vec3(0.88,0.62,0.40), min(swirl,1.0)*smoothstep(0.42,0.7,fbm(q*22.0)));
    col = mix(col, vec3(0.20,0.12,0.11), smoothstep(0.7,0.95,abs(q.y)));
    o = vec4(col, smoothstep(0.1,-0.8,band)*smoothstep(0.45,0.75,fbm(w*11.0)));
  } else if(uPart<2){
    // a map of the globe: round it from left to right, from pole to pole upwards
    vec2 m = gl_FragCoord.xy/uRes;
    float lon = (m.x-0.5)*6.2831853, lat = (m.y-0.5)*3.1415927;
    vec3 q = vec3(cos(lat)*sin(lon), sin(lat), cos(lat)*cos(lon));
    q += (vec3(noise(q*4.0),noise(q*4.0+7.0),noise(q*4.0+13.0))-0.5)*0.16;
    if(uPart==0){
      vec3 rock = mix(vec3(0.035,0.027,0.024), vec3(0.20,0.135,0.10), smoothstep(0.35,0.95,fbm(q*5.0)));
      o = vec4(rock, height(q));
    } else {
      float land = fbm(q*2.0+11.0);
      vec3 wq = q + (vec3(fbm(q*6.0),fbm(q*6.0+3.0),fbm(q*6.0+9.0))-0.5)*0.42;
      vec2 v = cells(wq*3.6); float width = 0.015+0.11*pow(noise(q*7.0+2.0),2.0); float seam = 1.0-smoothstep(0.0,width,v.y-v.x);
      vec2 w = cells(wq*12.0); float fine = 1.0-smoothstep(0.0,0.05,w.y-w.x);
      float where = smoothstep(0.54,0.36,land);
      float glow = smoothstep(0.35,0.7,noise(q*5.0+uT*0.06));
      float heat = seam*(where*(0.3+glow)) + fine*where*glow*0.35 + seam*0.04;
      vec3 col = vec3(0.9,0.12,0.008)*heat*1.5 + vec3(1.0,0.45,0.08)*pow(heat,3.0)*1.1;
      float lake = smoothstep(0.38,0.27,land + 0.07*(noise(q*19.0)-0.5));
      vec3 sq = wq*8.0;
      float raft = smoothstep(0.42,0.58,fbm(sq));
      vec3 sea = mix(vec3(1.3,0.28,0.02), vec3(0.09,0.012,0.004), raft) + vec3(1.2,0.7,0.2)*pow(1.0-abs(noise(sq*2.5)*2.0-1.0),8.0)*(1.0-raft);
      o = vec4(mix(col, sea, lake*0.95), lake);
    }
  } else {
    // the thrown-out sheet, over a wide field so that it has no edge
    vec2 uv = (gl_FragCoord.xy - 0.5*uRes)/uRes.y * 1.7;
    vec3 ro = vec3(0.0), rd = normalize(vec3(uv*0.86, 1.0));
    vec3 axis = normalize(vec3(0.66,0.72,-0.22)), hit = vec3(-0.34,-0.30,5.2) + axis*1.07;
    vec4 s = splash(ro,rd,-1.0,hit,axis);
    vec2 rim = abs(gl_FragCoord.xy/uRes-0.5)*2.0;
    float a = (1.0-s.a)*(1.0-smoothstep(0.8,1.0,max(rim.x,rim.y)));
    vec3 c = s.rgb/max(1.0-s.a,1e-3); c = (c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14); c = pow(clamp(c,0.0,1.0), vec3(1.0/2.2));
    o = vec4(c*a, a);
  }
}`;
// a world: the maps laid round a ball, lit by the Sun where it stands
const BALL_VERT = `
  varying vec3 vObj, vPos, vN, vEast, vNorth;
  void main(){
    vObj = normalize(position);
    vec3 east = normalize(vec3(vObj.z, 0.0, -vObj.x) + vec3(1e-5, 0.0, 0.0));
    mat3 m = mat3(modelMatrix);
    vN = normalize(m*vObj); vEast = normalize(m*east); vNorth = normalize(m*cross(vObj, east));
    vec4 p = modelMatrix*vec4(position,1.0); vPos = p.xyz;
    gl_Position = projectionMatrix*viewMatrix*p;
  }`;
const BALL_FRAG = `
  precision highp float;
  varying vec3 vObj, vPos, vN, vEast, vNorth;
  uniform sampler2D uRock, uLava;
  uniform vec2 uTexel;
  uniform vec3 uSun, uFill, uHit;
  uniform float uTime, uCool, uWound, uShow;
  void main(){
    vec3 n = normalize(vObj);
    vec2 m = vec2(atan(n.x,n.z)/6.2831853+0.5, asin(clamp(n.y,-1.0,1.0))/3.1415927+0.5);
    vec4 rock = texture2D(uRock, m), lava = texture2D(uLava, m);
    float he = texture2D(uRock, m+vec2(uTexel.x,0.0)).a, hn = texture2D(uRock, m+vec2(0.0,uTexel.y)).a;
    float ce = max(sqrt(1.0-n.y*n.y), 0.15);
    vec3 N = normalize(vN);
    vec3 M = normalize(N - (normalize(vEast)*(he-rock.a)/(uTexel.x*6.2831853*ce) + normalize(vNorth)*(hn-rock.a)/(uTexel.y*3.1415927))*0.08);
    vec3 L = normalize(uSun - vPos), V = normalize(cameraPosition - vPos);
    float side = dot(N,L);
    float lit = max(dot(M,L),0.0)*smoothstep(-0.15,0.2,side);
    vec3 col = rock.rgb*(vec3(1.0,0.82,0.6)*lit*6.0 + vec3(0.62,0.34,0.3)*(0.25+max(dot(M,uFill),0.0))*1.2)*(1.0-0.9*lava.a);
    float flick = 0.85 + 0.3*sin(uTime*0.9 + rock.a*40.0);
    col += lava.rgb*flick*(1.0-0.35*uCool);
    float toHit = length(N-uHit)*1.05, ragged = toHit*(0.55+0.45*rock.a);
    col += uWound*(vec3(2.8,1.5,0.6)*exp(-ragged*ragged*30.0) + vec3(1.5,0.45,0.06)*exp(-ragged*ragged*4.5)*(0.3+rock.a*0.8));
    col += uWound*vec3(1.4,0.55,0.12)*exp(-pow((ragged-0.62-0.03*sin(uTime*0.4))/0.035,2.0))*0.8;
    float edge = 1.0-max(dot(N,V),0.0);
    col += vec3(1.0,0.5,0.2)*pow(edge,4.0)*smoothstep(-0.35,0.45,side)*2.6;
    col = (col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14);
    gl_FragColor = vec4(pow(clamp(col,0.0,1.0), vec3(1.0/2.2)), 1.0);
  }`;
const JUP_VERT = `
  uniform vec3 uHit;
  uniform float uSince;
  varying vec3 vObj, vPos, vN, vAway;
  varying float vSlope;
  float shape(float d){
    float open_ = smoothstep(0.0, 0.45, uSince)*(1.0-0.75*smoothstep(1.8, 4.5, uSince));
    float r = 1.25*(1.0-exp(-max(uSince,0.0)*0.42));
    return open_*(-0.26*exp(-d*d/0.05) + 0.11*exp(-pow((d-0.4)/0.09,2.0)))
      + smoothstep(0.1,0.5,uSince)*0.03*exp(-pow((d-r)/0.08,2.0))*exp(-uSince*0.45);
  }
  void main(){
    vObj = normalize(position);
    float d = length(vObj-uHit);
    float h = shape(d);
    vSlope = (shape(d+0.02)-h)/0.02;
    mat3 m = mat3(modelMatrix);
    vN = normalize(m*vObj);
    vAway = normalize(m*(vObj*dot(vObj,uHit)-uHit) + vec3(1e-5));
    vec4 p = modelMatrix*vec4(position*(1.0+h),1.0); vPos = p.xyz;
    gl_Position = projectionMatrix*viewMatrix*p;
  }`;
const JUP_FRAG = `
  precision highp float;
  varying vec3 vObj, vPos, vN, vAway;
  varying float vSlope;
  uniform sampler2D uMap;
  uniform vec3 uSun, uHit;
  uniform float uTime, uSince, uShow;
  void main(){
    vec3 n = normalize(vObj);
    // the clouds are shoved out from where it strikes, and wound into a whirl there
    float dh = length(n-uHit);
    vec3 q = n;
    if(uSince>0.0){
      float a = 2.6*exp(-dh*dh/0.11)*smoothstep(0.0,2.6,uSince), cs = cos(a), sn = sin(a);
      q = q*cs + cross(uHit,q)*sn + uHit*dot(uHit,q)*(1.0-cs);
      vec3 out_ = normalize(q*dot(q,uHit)-uHit + vec3(1e-5));
      float front = 0.3+0.5*(1.0-exp(-uSince*0.8));
      q = normalize(q - out_*0.2*exp(-pow((dh-front*0.7)/0.2,2.0))*smoothstep(0.0,0.6,uSince));
    }
    vec2 m = vec2(atan(q.x,q.z)/6.2831853+0.5, asin(clamp(q.y,-1.0,1.0))/3.1415927+0.5);
    // (the bands go round at their own speeds)
    m.x += uTime*0.0035*sin(q.y*11.0);
    vec4 c = texture2D(uMap, m);
    vec3 N = normalize(vN), L = normalize(uSun - vPos), V = normalize(cameraPosition - vPos);
    float side = dot(N,L), ndv = max(dot(N,V),0.0);
    float lit = smoothstep(-0.12,0.75,dot(normalize(N - normalize(vAway)*vSlope*0.9),L));
    vec3 col = c.rgb*(vec3(1.0,0.9,0.76)*lit*1.5 + vec3(0.10,0.055,0.05))*(0.45+0.55*sqrt(ndv));
    col += vec3(0.55,0.10,0.02)*c.a*(1.0-0.7*lit)*0.55;
    // the blow: a dark torn scar, rings running out from it, fire where it went in
    if(uSince>0.0){
      float d = length(n-uHit);
      float torn = d*(0.75 + 0.5*texture2D(uMap, m*3.0).r + 0.12*sin(atan(n.y-uHit.y, n.x-uHit.x)*7.0));
      float scar = (1.0-smoothstep(0.10,0.34,torn))*smoothstep(0.1,1.4,uSince);
      col = mix(col, vec3(0.07,0.035,0.028)*(0.4+lit), scar*0.9);
      float r = 1.25*(1.0-exp(-uSince*0.42));
      col += vec3(1.5,0.75,0.3)*(exp(-pow((d-r)/0.028,2.0)) + 0.5*exp(-pow((d-r*0.62)/0.02,2.0)))*exp(-uSince*0.38);
      float hot = exp(-torn*torn*26.0)*exp(-uSince*0.55) + exp(-torn*torn*130.0)*0.35;
      // the hollow where the body goes in: dark and torn inside, its lip glowing, strongest on one side (a sickle)
      float open_ = smoothstep(0.0,0.3,uSince);
      float lipAt = 0.27+0.07*smoothstep(0.0,1.5,uSince);
      col *= 1.0 - 0.85*open_*(1.0-smoothstep(lipAt-0.09,lipAt,torn))*(1.0-0.5*smoothstep(2.0,4.5,uSince));
      vec3 low = normalize(vec3(0.0,-1.0,0.0) - uHit*dot(vec3(0.0,-1.0,0.0),uHit));
      float sickle = 0.25 + 0.95*pow(max(dot(normalize(n-uHit+vec3(1e-5)), normalize(low+vec3(-0.6,0.0,0.0))),0.0),1.5);
      float fade = 1.0-smoothstep(1.6,4.2,uSince);
      col += vec3(5.0,3.3,1.4)*exp(-pow((torn-lipAt)/0.022,2.0))*open_*sickle*fade + vec3(1.6,0.55,0.05)*exp(-pow((torn-lipAt-0.035)/0.07,2.0))*open_*sickle*fade;
      col += vec3(2.2,0.7,0.1)*exp(-torn*torn*90.0)*exp(-uSince*1.1);
    }
    col += vec3(0.9,0.55,0.35)*pow(1.0-ndv,3.0)*smoothstep(-0.2,0.6,side)*0.9;
    col = (col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14);
    gl_FragColor = vec4(pow(clamp(col,0.0,1.0), vec3(1.0/2.2)), uShow);
  }`;
// the thin hot air round a world: brightest where the Sun stands behind it
const AIR_VERT = `varying vec3 vPos, vC; varying float vR; void main(){ vC = modelMatrix[3].xyz; vR = length(modelMatrix[0].xyz); vec4 p = modelMatrix*vec4(position,1.0); vPos = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`;
const AIR_FRAG = `
  precision highp float;
  varying vec3 vPos, vC; varying float vR;
  uniform vec3 uSun;
  uniform float uShow;
  void main(){
    vec3 rd = normalize(vPos-cameraPosition), SUN = normalize(uSun - vC);
    vec3 q = cameraPosition + rd*dot(vC-cameraPosition, rd);
    float out_ = length(q-vC)/vR - 1.0;
    if(out_<0.0) discard;
    float towards = max(dot(normalize(q-vC), normalize(SUN - rd*dot(SUN,rd) + 1e-4)),0.0);
    float fwd = pow(max(dot(rd,SUN),0.0),6.0);
    vec3 col = (vec3(1.0,0.42,0.14)*exp(-out_/0.033) + vec3(0.7,0.2,0.12)*exp(-out_/0.14)*0.3) * (0.14 + 1.8*pow(towards,3.0)*(0.3+fwd));
    gl_FragColor = vec4(col*(1.0-smoothstep(0.1,0.24,out_))*uShow, 0.0);
  }`;

export function makeCollision(renderer, phone) {
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = keep(new THREE.PlaneGeometry(2, 2));
  const over = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

  const bake = keep(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: BAKE_VERT, fragmentShader: BAKE_FRAG, uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uPart: { value: 0 }, uOct: { value: 5 }, uCorners: { value: 8 }, uSteps: { value: 48 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending }));
  const bakeScene = new THREE.Scene();
  const bakeQuad = new THREE.Mesh(quadGeo, bake);
  bakeQuad.frustumCulled = false;
  bakeScene.add(bakeQuad);

  // the maps of the globe (rock and height; lava and seas), and the sheet
  const wide = phone ? 1536 : 2048;
  const size = new THREE.Vector2();
  renderer.getSize(size);
  const k = Math.min(window.devicePixelRatio || 1, phone ? 1.1 : 1.4);
  const sheetW = Math.max(2, Math.round(size.x * k)), sheetH = Math.max(2, Math.round(size.y * k));
  const target = (w, h) => keep(new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping }));
  const maps = [target(wide, wide / 2), target(wide, wide / 2), target(sheetW, sheetH), target(wide, wide / 2)];
  const COLS = 6, ROWS = 24;
  let part = 0, tile = 0, asked = false, compiled = false;
  const step = () => {
    if (part >= maps.length) return;
    const t = maps[part];
    bake.uniforms.uPart.value = part;
    bake.uniforms.uRes.value.set(t.width, t.height);
    const x = tile % COLS, y = Math.floor(tile / COLS);
    t.scissorTest = true;
    t.scissor.set(Math.floor((x * t.width) / COLS), Math.floor((y * t.height) / ROWS), Math.ceil(t.width / COLS) + 1, Math.ceil(t.height / ROWS) + 1);
    renderer.setRenderTarget(t);
    renderer.render(bakeScene, flat);
    renderer.setRenderTarget(null);
    if (++tile >= COLS * ROWS) (tile = 0), part++;
  };

  // the worlds themselves, to be put into the scene
  const group = new THREE.Group();
  const ball = keep(new THREE.SphereGeometry(1, phone ? 96 : 128, phone ? 64 : 96));
  const shell = keep(new THREE.SphereGeometry(1.26, 48, 32));
  const sunAt = new THREE.Vector3(), fill = new THREE.Vector3();
  const world = () => {
    const u = { uRock: { value: maps[0].texture }, uLava: { value: maps[1].texture }, uTexel: { value: new THREE.Vector2(1 / wide, 2 / wide) }, uSun: { value: sunAt }, uFill: { value: fill }, uHit: { value: new THREE.Vector3(0, 1, 0) }, uTime: { value: 0 }, uCool: { value: 0 }, uWound: { value: 0 }, uShow: { value: 0 } };
    const mesh = new THREE.Mesh(ball, keep(new THREE.ShaderMaterial({ vertexShader: BALL_VERT, fragmentShader: BALL_FRAG, uniforms: u })));
    const air = new THREE.Mesh(shell, keep(new THREE.ShaderMaterial({ vertexShader: AIR_VERT, fragmentShader: AIR_FRAG, uniforms: { uSun: u.uSun, uShow: u.uShow }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    mesh.add(air);
    mesh.visible = false;
    group.add(mesh);
    return { mesh, u };
  };
  const big = world(), small = world();
  const jupU = { uMap: { value: maps[3].texture }, uSun: { value: sunAt }, uHit: { value: new THREE.Vector3(0, 0, 1) }, uTime: { value: 0 }, uSince: { value: -1 }, uShow: { value: 0 } };
  const jupiter = new THREE.Mesh(ball, keep(new THREE.ShaderMaterial({ vertexShader: JUP_VERT, fragmentShader: JUP_FRAG, uniforms: jupU, transparent: true })));
  const jupAir = new THREE.Mesh(keep(new THREE.SphereGeometry(1.26, 48, 32)), keep(new THREE.ShaderMaterial({ vertexShader: AIR_VERT, fragmentShader: AIR_FRAG, uniforms: { uSun: jupU.uSun, uShow: { value: 0 } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  jupiter.add(jupAir);
  jupiter.visible = false;
  group.add(jupiter);
  // what is laid over the picture
  const scene = new THREE.Scene();
  let order = 0;
  const add = (o) => {
    o.frustumCulled = false;
    o.renderOrder = order++;
    scene.add(o);
    return o;
  };
  const aspect = { value: 1 };
  const sheetU = { uMap: { value: maps[2].texture }, uPivot: { value: new THREE.Vector2() }, uOff: { value: new THREE.Vector2() }, uScale: { value: 1 }, uShow: { value: 0 }, uAspect: aspect, uBright: { value: 1 }, uWide: { value: 1.7 } };
  add(new THREE.Mesh(quadGeo, keep(new THREE.ShaderMaterial({ vertexShader: LAY_VERT, fragmentShader: LAY_FRAG, uniforms: sheetU, ...over }))));
  const flashU = { uPivot: { value: new THREE.Vector2() }, uShow: { value: 0 }, uAspect: aspect, uWhite: { value: 0 } };
  add(new THREE.Mesh(quadGeo, keep(new THREE.ShaderMaterial({ vertexShader: LAY_VERT, fragmentShader: FLASH_FRAG, uniforms: flashU, ...over }))));
  const sprayU = { uPivot: { value: new THREE.Vector2() }, uShow: { value: 0 }, uAspect: aspect, uRad: { value: 0.2 }, uSince: { value: 0 } };
  add(new THREE.Mesh(quadGeo, keep(new THREE.ShaderMaterial({ vertexShader: LAY_VERT, fragmentShader: SPRAY_FRAG, uniforms: sprayU, ...over }))));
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
  const points = (n, make, vertexShader, uniforms) => {
    const s = new Float32Array(n * 4), geo = keep(new THREE.BufferGeometry());
    for (let i = 0; i < n; i++) s.set(make(), i * 4);
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(s, 4));
    add(new THREE.Points(geo, keep(new THREE.ShaderMaterial({ vertexShader, fragmentShader: STONE_FRAG, uniforms, ...over }))));
  };
  const orbitU = { uTime: { value: 0 }, uAspect: aspect, uPix: { value: 800 }, uRad: { value: 0.2 }, uPivot: { value: new THREE.Vector2() }, uShow: { value: 0 }, uLit: { value: 0.5 } };
  points(phone ? 200 : 300, () => [rnd() * 6.2832, 1.18 + 0.75 * rnd() ** 1.4, 0.003 + 0.014 * rnd() ** 4, rnd()], ORBIT_VERT, orbitU);
  const stoneAt = { value: new THREE.Vector2() };
  const stoneU = { uAge: age, uAspect: aspect, uPix: { value: 800 }, uZoom: { value: 1 }, uPivot: stoneAt, uShow: { value: 0 }, uLit: { value: 0 } };
  points(30, () => [(rnd() - 0.5) * 0.62, (rnd() - 0.5) * 0.95, 0.006 + 0.03 * rnd() ** 3, rnd()], STONE_VERT, stoneU);

  const right = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3(), axis = new THREE.Vector3(), v = new THREE.Vector3(), local = new THREE.Vector3(), turn = new THREE.Quaternion();
  const hitAt = new THREE.Vector3(), mid = new THREE.Vector2(), at = new THREE.Vector2();
  // a place in the picture, measured in picture heights from its middle
  const onScreen = (p, camera, out) => {
    v.copy(p).project(camera);
    return out.set((v.x * camera.aspect) / 2, v.y / 2);
  };
  const HIT_THEN = new THREE.Vector2((-0.34 + 0.66 * 1.07) / (5.2 - 0.22 * 1.07) / 0.86, (-0.3 + 0.72 * 1.07) / (5.2 - 0.22 * 1.07) / 0.86); // (the wound in the sheet's own picture)
  const RA_SEEN = 1.05 / 5.2 / 0.86; // (and the big world's radius there)
  let struck = 0, earthly = 0, hitSet = false;
  const hitObj = new THREE.Vector3();

  return {
    group,
    get ready() {
      return part >= maps.length;
    },
    get left() {
      return part >= maps.length ? 0 : (maps.length - part) * COLS * ROWS - tile;
    },
    // a few pieces of the maps each frame (more when nothing else is heavy)
    work(many) {
      if (!asked) {
        asked = true;
        // (where the driver can, this runs beside the scene; a freeze of many seconds otherwise)
        renderer.setRenderTarget(maps[0]);
        renderer.compileAsync(bakeScene, flat).then(() => (compiled = true));
        renderer.setRenderTarget(null);
      }
      if (!compiled) return;
      for (let i = 0; i < many; i++) step();
    },
    // how far the globes have taken the place of the gathering Jupiter and Earth
    jupiterThere: (t) => (part >= maps.length ? smooth(t, JUP, JUP + 1.6) : 0),
    earthThere: (t) => (part >= maps.length ? smooth(t, EARTH, EARTH + 0.8) : 0),
    // put the worlds where they belong, the camera already set
    place(t, jupAt, RJ, earthAt, RE, camera, sun) {
      camera.matrixWorld.extractBasis(right, up, back);
      sunAt.copy(sun);
      fill.set(0, 0, 0).addScaledVector(right, -0.7).addScaledVector(up, 0.25).addScaledVector(back, 0.6).normalize();
      // --- Jupiter
      struck = this.jupiterThere(t);
      const since = t - BLOW;
      jupiter.visible = struck > 0.001;
      jupiter.position.copy(jupAt);
      jupiter.scale.setScalar(RJ * (0.82 + 0.18 * struck));
      jupiter.rotation.set(0.05, t * 0.05, 0.06);
      jupiter.updateMatrixWorld();
      jupU.uShow.value = struck;
      jupU.uTime.value = t;
      jupU.uSince.value = since;
      jupAir.material.uniforms.uShow.value = 0.55 * struck;
      // where it strikes: on the side toward us, up and to the right; after the blow the place stays on the planet
      axis.set(0, 0, 0).addScaledVector(back, 0.78).addScaledVector(right, 0.5).addScaledVector(up, 0.3).normalize();
      if (since <= 0 || !hitSet) {
        jupiter.getWorldQuaternion(turn).invert();
        hitObj.copy(axis).applyQuaternion(turn);
        hitSet = since > 0;
      }
      jupU.uHit.value.copy(hitObj);
      local.copy(hitObj).applyQuaternion(jupiter.quaternion);
      hitAt.copy(jupAt).addScaledVector(local, RJ * 1.02);
      // the body: from far up on the right, ever faster, and gone into the clouds
      const come = Math.min(1, Math.max(0, (t - COMES) / (BLOW - COMES)));
      small.mesh.visible = jupiter.visible && t > COMES && since < 1.45;
      axis.addScaledVector(right, 0.5).addScaledVector(up, 0.35).normalize();
      small.mesh.position.copy(hitAt).addScaledVector(axis, RJ * 2.6 * (1 - come ** 1.6));
      // (into the clouds and on, deeper, until the planet has closed over it)
      small.mesh.position.addScaledVector(local, -RJ * 0.66 * smooth(since, 0, 1.4));
      small.mesh.scale.setScalar(RJ * 0.25 * smooth(t, COMES, COMES + 0.6) * (1 - 0.35 * smooth(since, 0.5, 1.4)));
      small.mesh.rotation.set(0.6, 4.1 + t * 0.4, 0.3);
      small.u.uTime.value = t;
      small.u.uShow.value = 0.8;
      // --- the Earth
      earthly = this.earthThere(t);
      big.mesh.visible = earthly > 0.001;
      big.mesh.position.copy(earthAt);
      big.mesh.scale.setScalar(RE);
      big.mesh.rotation.set(0.25, 1.9 + t * 0.045, 0.1);
      big.u.uTime.value = t;
      big.u.uShow.value = earthly;
      big.u.uCool.value = 0.6;
    },
    // and lay the glow, the drops and the rubble over the picture
    draw(t, camera) {
      const since = t - BLOW;
      // (the blow is over when the camera has gone on to Saturn)
      const atBlow = struck * (1 - smooth(since, 3.6, 5.4));
      if (atBlow <= 0 && earthly <= 0) return;
      aspect.value = camera.aspect;
      camera.updateMatrixWorld();
      const radiusSeen = (mesh) => mesh.scale.x / camera.position.distanceTo(mesh.position) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      onScreen(hitAt, camera, at);
      const z = (radiusSeen(jupiter) / RA_SEEN) * 0.6;
      zoom.value = z;
      pivot.value.copy(at);
      const grow = since > 0 ? 0.16 + 0.84 * (1 - Math.exp(-since * 1.5)) + 0.09 * since : 0.01;
      sheetU.uPivot.value.copy(HIT_THEN);
      sheetU.uScale.value = grow * z;
      sheetU.uOff.value.copy(at).sub(HIT_THEN);
      sheetU.uShow.value = 0.3 * atBlow * smooth(since, 0.15, 0.6) * (1 - smooth(since, 1.2, 3.6));
      sheetU.uBright.value = 1 + 0.6 * Math.exp(-Math.max(since, 0) * 2);
      flashU.uPivot.value.copy(at);
      flashU.uShow.value = since > 0 ? atBlow * (0.03 + 0.75 * Math.exp(-since * 5)) : 0;
      flashU.uWhite.value = since > 0 && since < 0.9 ? atBlow * 0.4 * Math.exp(-since * 9) * smooth(since, 0, 0.05) : 0;
      sprayU.uPivot.value.copy(at);
      sprayU.uSince.value = Math.max(0, since);
      sprayU.uRad.value = radiusSeen(jupiter) * 0.85;
      sprayU.uShow.value = atBlow * smooth(since, 0.02, 0.2) * (1 - smooth(since, 1.6, 4.4));
      age.value = since;
      dropU.uShow.value = 0.6 * atBlow;
      stoneAt.value.copy(at);
      stoneU.uShow.value = atBlow * smooth(since, 0, 0.3);
      stoneU.uLit.value = since > 0 ? Math.exp(-since * 0.5) : 0;
      stoneU.uPix.value = orbitU.uPix.value = renderer.domElement.height;
      orbitU.uShow.value = earthly * smooth(t, EARTH + 1, EARTH + 4);
      orbitU.uTime.value = t;
      onScreen(big.mesh.position, camera, orbitU.uPivot.value);
      orbitU.uRad.value = radiusSeen(big.mesh);
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(scene, flat);
      renderer.autoClear = auto;
    },
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
