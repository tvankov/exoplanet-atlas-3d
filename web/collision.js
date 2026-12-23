// the great blow on the young Jupiter, and the young Earth: molten globes that are really in the scene, lit by its Sun. Their surface
// (rock, height, lava) is far too rich to reckon anew every frame, so it is worked out once, as maps of a whole globe, in small pieces
// while the scene begins; so is the sheet of thrown-out rock. Glow, drops, stones and the ring of rubble are laid over the picture
// where the worlds stand in it. An artist's picture, and Jupiter least of all looked so: it has no solid ground.
import * as THREE from "three";
import { makeBurst } from "./burst.js";

const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
// the moment of the blow; when the worlds come into the picture; when the two have become one
export const BLOW = 17.2;
// Jupiter is there from FROM, the body comes from COMES, and at MERGE it has gone into the planet; the Earth is a globe from EARTH
const FROM = 9.5, MERGE = 999, EARTH = 27.0; // (the two never become one here: the body stays stuck)
const BODY = 0.36; // (its size against Jupiter's)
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
// the rocks the blow throws out: from the place of the blow, mostly away from the planet, tumbling and slowing
const THROWN_VERT = `
  uniform float uAge, uAspect, uPix, uZoom;
  uniform vec2 uPivot;
  attribute vec4 aSeed; // angle, speed, size, lag
  varying vec3 vS;
  void main(){
    float age = max(uAge - aSeed.w, 0.0);
    float a = aSeed.x;
    vec2 d = vec2(cos(a), sin(a));
    vec2 p = uPivot + (d*aSeed.y*(1.0-exp(-age*0.55)) + vec2(0.0,-0.004*age*age)) * uZoom;
    vS = vec3(-d, fract(a*3.7 + age*(0.05+0.1*fract(aSeed.y*31.0))));
    gl_PointSize = aSeed.z * uPix * uZoom * step(0.001, uAge - aSeed.w) * (0.6 + 0.4*min(age,1.0));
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
    // the young Jupiter after a concept Todor gave: flowing cloud bands, one great whirl, glow breaking out along the flow.
    // r: height of the clouds, g: which colour, b: fine threads, a: the glow
    vec2 m = gl_FragCoord.xy/uRes;
    float lon = (m.x-0.5)*6.2831853, lat = (m.y-0.5)*3.1415927;
    vec3 q = vec3(cos(lat)*sin(lon), sin(lat), cos(lat)*cos(lon));
    // the whirl: everything near its heart is wound round it
    vec3 c = vec3(cos(-0.3)*sin(0.22), sin(-0.3), cos(-0.3)*cos(0.22));
    float far = length((q-c)*vec3(0.7,1.45,0.7))*2.5; // (the larger this factor, the smaller the whirl)
    float wind = 5.5*exp(-far*far/0.065);
    vec3 s = q*cos(wind) + cross(c,q)*sin(wind) + c*dot(c,q)*(1.0-cos(wind));
    vec3 warp = vec3(fbm(s*2.6), fbm(s*2.6+5.0), fbm(s*2.6+11.0))-0.47;
    vec3 turb = vec3(fbm(s*9.0+2.0), fbm(s*9.0+7.0), fbm(s*9.0+13.0))-0.47;
    vec3 w = s + (warp*vec3(0.55,0.2,0.55) + turb*vec3(0.14,0.06,0.14))*(1.0 - 0.65*exp(-far*far/0.12)); // (calmer round the whirl, or it would be lost)
    float wide = fbm(w*vec3(1.6,9.0,1.6)+3.0);
    float narrow = fbm(w*vec3(3.5,23.0,3.5)+warp*4.0);
    float thread = pow(1.0-abs(fbm(w*vec3(4.0,21.0,4.0)+turb*6.0)*2.0-1.0), 4.0);
    float tone = clamp((wide-0.47)*2.2 + (narrow-0.47)*1.5 + 0.5, 0.0, 1.0);
    float high = clamp(wide*0.45 + narrow*0.45 + thread*0.22 + fbm(w*vec3(14.0,36.0,14.0))*0.06 - 0.04, 0.0, 1.0);
    float where = smoothstep(0.47,0.66, fbm(w*vec3(2.0,7.5,2.0)+31.0));
    float ring = exp(-pow((far-0.25)/0.065,2.0))*smoothstep(0.35,0.65,fbm(s*7.0+3.0));
    float glow = where*(0.25 + 0.9*thread + 1.2*max(narrow-0.45,0.0)) + ring*(0.45+thread);
    o = vec4(high, tone*(1.0-0.55*exp(-far*far/0.004)), thread, clamp(glow,0.0,1.0));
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
  uniform float uTime, uCool, uWound, uShow, uBand, uRim;
  uniform sampler2D uBandMap;
  uniform vec3 uKey; // (the side the light comes from)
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
    col += lava.rgb*flick*(1.0-0.35*uCool)*(1.0-uBand);
    if(uBand>0.5){
      // the young Jupiter: clouds lit from the side, the far side in shadow, glow running along the flow
      vec4 b = texture2D(uBandMap, m);
      float bx = texture2D(uBandMap, m+vec2(uTexel.x*4.0,0.0)).r, by = texture2D(uBandMap, m+vec2(0.0,uTexel.y*4.0)).r;
      vec2 stir = 0.003*vec2(sin(uTime*0.5 + n.y*19.0), cos(uTime*0.4 + n.x*15.0));
      float glow = texture2D(uBandMap, m+stir).a;
      vec3 P = normalize(N - (normalize(vEast)*(bx-b.r)/(uTexel.x*4.0*6.2831853*ce) + normalize(vNorth)*(by-b.r)/(uTexel.y*4.0*3.1415927))*0.085);
      vec3 cloud = mix(vec3(0.018,0.007,0.004), vec3(0.11,0.032,0.008), smoothstep(0.15,0.4,b.g));
      cloud = mix(cloud, vec3(0.34,0.11,0.022), smoothstep(0.42,0.68,b.g));
      cloud = mix(cloud, vec3(0.62,0.3,0.085), smoothstep(0.72,1.0,b.g));
      cloud *= (0.65 + 0.65*b.r) * (1.0 + 0.25*b.b);
      float facing = dot(N,uKey);
      float day = max(dot(P,uKey), 0.0)*smoothstep(-0.05,0.55,facing);
      col = cloud*(vec3(1.05,0.8,0.52)*day*1.75 + vec3(0.085,0.042,0.028));
      vec3 fire = vec3(0.3,0.03,0.001)*smoothstep(0.12,0.42,glow) + vec3(1.15,0.3,0.008)*smoothstep(0.38,0.75,glow) + vec3(1.6,0.95,0.25)*smoothstep(0.78,1.0,glow);
      col += fire*(0.5 + 0.55*b.r)*(0.22 + 0.78*smoothstep(-0.35,0.45,facing));
      float rim = pow(1.0-max(dot(N,V),0.0), 3.0);
      col += vec3(1.0,0.36,0.07)*rim*(0.03 + 1.5*smoothstep(0.1,0.9,facing));
    }
    float toHit = length(N-uHit)*1.05, ragged = toHit*(0.55+0.45*rock.a);
    col += uWound*(1.0-0.45*uBand)*(vec3(2.8,1.5,0.6)*exp(-ragged*ragged*30.0) + vec3(1.5,0.45,0.06)*exp(-ragged*ragged*4.5)*(0.3+rock.a*0.8));
    col += uWound*vec3(1.4,0.55,0.12)*exp(-pow((ragged-0.62-0.03*sin(uTime*0.4))/0.035,2.0))*0.8;
    // where the body stands in the planet: a seam of white-hot rock, and glow running out of it
    float seam = length(N-uHit) + (rock.a-0.6)*0.16 + 0.015*sin(uTime*2.0+rock.a*30.0);
    col += step(0.01,uRim)*uWound*(vec3(3.2,1.7,0.6)*exp(-pow((seam-uRim)/0.06,2.0)) + vec3(1.5,0.42,0.05)*exp(-pow((seam-uRim)/0.22,2.0))*(0.4+rock.a*0.9));
    float edge = 1.0-max(dot(N,V),0.0);
    col += vec3(1.0,0.5,0.2)*pow(edge,4.0)*smoothstep(-0.35,0.45,side)*2.6*(1.0-0.9*uBand);
    col = (col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14);
    gl_FragColor = vec4(pow(clamp(col,0.0,1.0), vec3(1.0/2.2)), 1.0);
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

// what breaks out between the two: real rocks of both, glowing where they were torn apart, that drift slowly off and cool
const CHUNK_VERT = `
  attribute float aKind;
  varying vec3 vPos, vObj; varying float vKind;
  void main(){
    vKind = aKind; vObj = position;
    vec4 p = modelMatrix*instanceMatrix*vec4(position,1.0); vPos = p.xyz;
    gl_Position = projectionMatrix*viewMatrix*p;
  }`;
const CHUNK_FRAG = `
  precision highp float;
  varying vec3 vPos, vObj; varying float vKind;
  uniform vec3 uSun, uAt;
  uniform float uHot;
  float hash(vec3 p){ p = fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float grain(vec3 x){ return noise(x)*0.55 + noise(x*2.7)*0.3 + noise(x*7.1)*0.15; }
  void main(){
    vec3 N = normalize(cross(dFdx(vPos), dFdy(vPos)));
    vec3 q = vObj*3.2 + vKind*47.0;
    float g = grain(q);
    // a rough, pitted skin
    N = normalize(N + (vec3(grain(q+vec3(0.35,0,0)), grain(q+vec3(0,0.35,0)), grain(q+vec3(0,0,0.35))) - g)*1.6);
    float sun = max(dot(N, normalize(uSun - vPos)), 0.0);
    vec3 toP = normalize(uAt - vPos);
    float fire = max(dot(N, toP), 0.0);          // (the planet below lights them orange)
    vec3 rock = mix(vec3(0.018,0.013,0.012), vec3(0.13,0.085,0.065), g*g);
    vec3 col = rock*(0.25 + 2.6*sun) + vec3(1.0,0.28,0.035)*pow(fire,1.6)*(0.16+g*0.3);
    float crack = pow(1.0 - abs(noise(q*1.3+9.0)*2.0 - 1.0), 14.0)*smoothstep(0.45,0.75,noise(q*0.6));
    col += vec3(1.9,0.55,0.05)*crack*uHot*(0.35+fire);
    // a warm light on the side we see and a glowing edge, or they are flat black shapes against the bright behind
    vec3 V = normalize(cameraPosition - vPos);
    col += rock*vec3(0.9,0.5,0.3) + vec3(1.0,0.36,0.07)*pow(1.0-abs(dot(N,V)), 2.0)*0.28;
    col = (col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14);
    gl_FragColor = vec4(pow(clamp(col,0.0,1.0), vec3(1.0/2.2)), 1.0);
  }`;

function makeDebris(phone, keep) {
  const N = phone ? 280 : 420;
  const geo = keep(new THREE.IcosahedronGeometry(1, 2)), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + 0.45 * Math.sin(x * 4.1 + y * 2.3) * Math.sin(y * 3.7 + z * 5.3) + 0.24 * Math.sin(z * 9.1 + x * 6.7) + 0.16 * Math.sin(x * 13.3 - y * 11.7) * Math.sin(z * 12.1);
    p.setXYZ(i, x * k, y * k * 0.72, z * k * 0.88);
  }
  let s = 29;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const bits = Array.from({ length: N }, () => ({ around: rnd() * 6.2832, out: rnd(), push: 0.12 + 0.55 * rnd() ** 1.5, drift: 0.008 + 0.03 * rnd(), size: 0.004 + rnd() ** 5 * 0.026, lag: rnd() ** 2 * 1.1, spin: rnd() * 6.2832, turn: (rnd() - 0.5) * 0.9 }));
  geo.setAttribute("aKind", new THREE.InstancedBufferAttribute(Float32Array.from(bits, () => rnd()), 1));
  const uniforms = { uSun: { value: new THREE.Vector3() }, uHot: { value: 1 }, uAt: { value: new THREE.Vector3() } };
  const mesh = new THREE.InstancedMesh(geo, keep(new THREE.ShaderMaterial({ vertexShader: CHUNK_VERT, fragmentShader: CHUNK_FRAG, uniforms })), N);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const dummy = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3();
  return {
    mesh,
    // at, R: the great world; axis: towards where the other one struck
    update(t, since, at, R, axis, sun, there) {
      mesh.visible = there && since > 0;
      if (!mesh.visible) return;
      uniforms.uSun.value.copy(sun);
      uniforms.uAt.value.copy(at);
      uniforms.uHot.value = 0.35 + 0.9 * Math.exp(-since * 0.28);
      a.set(0, 0, 1).cross(axis).normalize();
      b.crossVectors(axis, a);
      bits.forEach((c, i) => {
        const age = Math.max(0, since - c.lag);
        // (from the ring where the two surfaces cross, outwards and a little up, fast at first and then slowly on and on)
        const far = c.push * (1 - Math.exp(-age * 1.1)) + c.drift * age;
        dir.copy(a).multiplyScalar(Math.cos(c.around)).addScaledVector(b, Math.sin(c.around)).addScaledVector(axis, c.out * 1.1).normalize();
        dummy.position.copy(at).addScaledVector(axis, R * 0.95).addScaledVector(a, Math.cos(c.around) * R * BODY * 0.9).addScaledVector(b, Math.sin(c.around) * R * BODY * 0.9).addScaledVector(dir, far * R);
        dummy.rotation.set(c.spin + age * c.turn, c.spin * 2 + age * c.turn * 0.7, c.spin * 3);
        dummy.scale.setScalar(age > 0 ? c.size * R * Math.min(1, age * 6) : 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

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
    const u = { uRock: { value: maps[0].texture }, uLava: { value: maps[1].texture }, uTexel: { value: new THREE.Vector2(1 / wide, 2 / wide) }, uSun: { value: sunAt }, uFill: { value: fill }, uHit: { value: new THREE.Vector3(0, 1, 0) }, uTime: { value: 0 }, uCool: { value: 0 }, uWound: { value: 0 }, uShow: { value: 0 }, uBand: { value: 0 }, uRim: { value: 0 }, uBandMap: { value: maps[3].texture }, uKey: { value: new THREE.Vector3(-1, 0, 0) } };
    const mesh = new THREE.Mesh(ball, keep(new THREE.ShaderMaterial({ vertexShader: BALL_VERT, fragmentShader: BALL_FRAG, uniforms: u })));
    const air = new THREE.Mesh(shell, keep(new THREE.ShaderMaterial({ vertexShader: AIR_VERT, fragmentShader: AIR_FRAG, uniforms: { uSun: u.uSun, uShow: u.uShow }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    mesh.add(air);
    mesh.visible = false;
    group.add(mesh);
    return { mesh, u };
  };
  const big = world(), small = world(), young = world();
  let held = false, held2 = false;
  const basis = new THREE.Matrix4(), facing = new THREE.Quaternion(), spin = new THREE.Quaternion(), limb = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const tilted = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0, 0.17));
  // the light breaking over the edge of the planet, with the streak a lens draws
  const flare = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.ShaderMaterial({
    vertexShader: LAY_VERT.replace("gl_Position = vec4(position.xy, 0.0, 1.0)", "gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0)"),
    fragmentShader: `precision highp float; varying vec2 vUv;
      void main(){ vec2 d = vUv - 0.5; float r = length(d);
        vec3 col = vec3(1.0,0.86,0.6)*exp(-r*r*900.0)*1.3 + vec3(1.0,0.5,0.14)*exp(-r*11.0)*0.45 + vec3(1.0,0.55,0.18)*exp(-d.y*d.y*9000.0)*exp(-abs(d.x)*6.0)*0.8;
        gl_FragColor = vec4(col*(1.0-smoothstep(0.35,0.5,r)), 1.0); }`,
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })));
  flare.visible = false;
  flare.renderOrder = 8;
  group.add(flare);
  const bent = new THREE.Vector3(), side = new THREE.Vector3();
  big.u.uBand.value = 1;
  const debris = makeDebris(phone, keep);
  group.add(debris.mesh);
  // the fire and the smoke of the blow
  const burst = makeBurst(phone ? { fire: 60, smoke: 90, sparks: 80, long: 7.5 } : { fire: 90, smoke: 130, sparks: 130, long: 7.5 }, 17);
  group.add(burst.points);
  const blowAt = new THREE.Vector3();
  trash.push(burst);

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
  points(30, () => [(rnd() - 0.5) * 0.62, (rnd() - 0.5) * 0.95, 0.003 + 0.012 * rnd() ** 3, rnd()], STONE_VERT, stoneU);
  const thrownU = { uAge: age, uAspect: aspect, uPix: stoneU.uPix, uZoom: zoom, uPivot: pivot, uShow: { value: 0 }, uLit: stoneU.uLit };
  points(phone ? 120 : 190, () => [1.0 + (rnd() - 0.5) * 4.6, 0.07 + 0.6 * rnd() ** 1.6, 0.002 + 0.01 * rnd() ** 3, rnd() ** 2 * 2.6], THROWN_VERT, thrownU);

  const right = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3(), axis = new THREE.Vector3(), v = new THREE.Vector3(), local = new THREE.Vector3(), turn = new THREE.Quaternion();
  const hitAt = new THREE.Vector3(), mid = new THREE.Vector2(), at = new THREE.Vector2();
  // a place in the picture, measured in picture heights from its middle
  const onScreen = (p, camera, out) => {
    v.copy(p).project(camera);
    return out.set((v.x * camera.aspect) / 2, v.y / 2);
  };
  const HIT_THEN = new THREE.Vector2((-0.34 + 0.66 * 1.07) / (5.2 - 0.22 * 1.07) / 0.86, (-0.3 + 0.72 * 1.07) / (5.2 - 0.22 * 1.07) / 0.86); // (the wound in the sheet's own picture)
  const RA_SEEN = 1.05 / 5.2 / 0.86; // (and the big world's radius there)
  let shown = 0;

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
        renderer.compileAsync(scene, flat).catch(() => {}); // (and the glow and rubble laid over the picture)
        // (where the driver can, this runs beside the scene; a freeze of many seconds otherwise)
        renderer.setRenderTarget(maps[0]);
        renderer.compileAsync(bakeScene, flat).then(() => (compiled = true));
        renderer.setRenderTarget(null);
      }
      if (!compiled) return;
      for (let i = 0; i < many; i++) step();
    },
    // how far the globes have taken the place of the gathering Jupiter and Earth
    jupiterThere: (t) => (part >= maps.length && t >= FROM ? 1 : 0), // (inside the flash of the Sun catching)
    earthThere: (t) => (part >= maps.length ? smooth(t, EARTH, EARTH + 0.8) : 0),
    // put the worlds where they belong: the big one at Jupiter's place, the young one at the Earth's; the camera already set
    place(t, earth, R, earthAt, RE, camera, sun) {
      shown = this.jupiterThere(t);
      const ripe = this.earthThere(t);
      young.mesh.visible = ripe > 0.001;
      young.mesh.position.copy(earthAt);
      young.mesh.scale.setScalar(RE);
      young.mesh.rotation.set(0.4, 0.7 + t * 0.045, 0.1);
      young.u.uTime.value = t;
      young.u.uShow.value = ripe;
      young.u.uCool.value = 0.6;
      big.mesh.visible = shown > 0.001;
      const since = t - BLOW, one = smooth(t, MERGE, MERGE + 1.1);
      small.mesh.visible = big.mesh.visible && one < 0.75;
      camera.matrixWorld.extractBasis(right, up, back);
      sunAt.copy(sun);
      fill.set(0, 0, 0).addScaledVector(right, -0.7).addScaledVector(up, 0.25).addScaledVector(back, 0.6).normalize();
      big.mesh.position.copy(earth);
      big.mesh.scale.setScalar(R);
      // the body falls in as under the planet's pull: on a bent path, ever faster; in the planet it is braked and stays stuck
      if (t < 15 || !held) {
        // (its direction is set while we arrive, and then holds: it must not swing round with the camera)
        axis.set(0, 0, 0).addScaledVector(right, 0.54).addScaledVector(up, 0.81).addScaledVector(back, 0.05).normalize();
        held = true;
      }
      const come = Math.min(1, Math.max(0, (t - FROM) / (BLOW - FROM)));
      // (how fast it comes in at the end, 2.2 * FAR / (BLOW - FROM), is also the speed it goes on with into the planet)
      const touch = 1 + BODY, FAR = 0.6, DEEP = BODY * 1.3, speed = (2.2 * FAR) / (BLOW - FROM);
      const gap = since < 0 ? touch + FAR * (1 - come ** 2.2) : touch - DEEP * (1 - Math.exp((-since * speed) / DEEP));
      bent.copy(axis).addScaledVector(side.crossVectors(axis, back).normalize(), -0.55 * (1 - come) ** 1.6).normalize();
      small.mesh.position.copy(earth).addScaledVector(bent, R * gap);
      small.mesh.scale.setScalar(R * BODY * shown);
      small.mesh.rotation.set(0.6 + Math.min(t, BLOW) * 0.21, 4.1 + Math.min(t, BLOW) * 0.33, 0.3); // (it tumbles until it strikes)
      // while we arrive, the planet turns its whirl to us and the light stands at its left; then both stay, only the planet turns on
      if (t < BLOW || !held2) {
        held2 = true;
        facing.setFromRotationMatrix(basis.makeBasis(right, up, back));
      }
      big.u.uKey.value.set(0, 0, 0).addScaledVector(right, -0.93).addScaledVector(up, 0.2).addScaledVector(back, -0.12).normalize();
      limb.set(0, 0, 0).addScaledVector(right, -0.975).addScaledVector(up, 0.22);
      big.mesh.quaternion.copy(facing).multiply(tilted).multiply(spin.setFromAxisAngle(Y, (t - BLOW) * 0.022));
      flare.visible = big.mesh.visible;
      flare.position.copy(big.mesh.position).addScaledVector(limb, R * 1.0).addScaledVector(back, R * 0.2);
      flare.quaternion.copy(camera.quaternion);
      flare.scale.setScalar(R * 3.2);
      // where the two surfaces cross, seen from each middle (as a chord on a ball of radius one)
      const chord = (a2, b2) => (since > 0 && gap < touch ? Math.sqrt(Math.max(0, 2 - (2 * (a2 * a2 + gap * gap - b2 * b2)) / (2 * a2 * gap))) : 0);
      big.u.uRim.value = chord(1, BODY);
      small.u.uRim.value = chord(BODY, 1);
      const hurt = smooth(since, -0.05, 0.25);
      for (const [w, dirTo] of [[big, 1], [small, -1]]) {
        w.u.uTime.value = t;
        w.u.uShow.value = shown;
        w.u.uCool.value = w === big ? smooth(t, MERGE + 0.5, MERGE + 4.5) * 0.5 : 0;
        w.u.uWound.value = hurt * (1 - smooth(t, MERGE, MERGE + 2.5));
        w.u.uHit.value.copy(axis).multiplyScalar(dirTo);
      }
      hitAt.copy(earth).addScaledVector(axis, R * 1.02);
      debris.update(t, since, earth, R, axis, sunAt, big.mesh.visible);
      // (a little towards the watcher: at the very place of the blow it would be hidden inside the body)
      blowAt.copy(camera.position).sub(hitAt).normalize().multiplyScalar(R * 0.48).add(hitAt);
      burst.update(big.mesh.visible ? since : -1, blowAt, R * 0.62, axis, renderer.domElement.height);
    },
    // and lay the glow, the drops and the rubble over the picture
    draw(t, camera) {
      if (t < 12) return; // (nothing to lay over the picture yet)
      // (the glow and the rubble of the blow are over when the camera has gone on; the ring belongs to the Earth)
      const near = 1 - smooth(t, BLOW + 4.4, BLOW + 6.2), ripe = this.earthThere(t);
      if (shown * near <= 0 && ripe <= 0) return;
      aspect.value = camera.aspect;
      const since = t - BLOW, one = smooth(t, MERGE, MERGE + 1.1), move = smooth(t, MERGE + 0.4, MERGE + 4.0);
      camera.updateMatrixWorld();
      onScreen(big.mesh.position, camera, mid);
      // how large the world stands in the picture, against how large it stood when the sheet was made
      const rad = big.mesh.scale.x / camera.position.distanceTo(big.mesh.position) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      const z = rad / RA_SEEN;
      onScreen(hitAt, camera, at);
      zoom.value = z;
      pivot.value.copy(at);
      const grow = since > 0 ? 0.18 + 0.82 * (1 - Math.exp(-since * 1.7)) + 0.07 * since : 0.01;
      sheetU.uPivot.value.copy(HIT_THEN);
      sheetU.uScale.value = grow * z * 0.66;
      sheetU.uOff.value.copy(at).sub(HIT_THEN);
      sheetU.uShow.value = near * shown * smooth(since, 0, 0.12) * (1 - 0.82 * smooth(since, 1.1, 3.0)) * (1 - smooth(t, MERGE, MERGE + 1.8));
      sheetU.uBright.value = 1 + 0.6 * Math.exp(-Math.max(since, 0) * 2);
      flashU.uPivot.value.copy(at).lerp(mid, one);
      const burst = (when, much) => (since > when ? much * Math.exp(-(since - when) * 3.5) * Math.min(1, (since - when) * 14) : 0);
      flashU.uShow.value = near * shown * (burst(0.8, 0.7) + burst(1.75, 0.55) + burst(2.8, 0.4) + (since > 0 ? 0.12 + 1.35 * Math.exp(-since * 2.2) : 0) * (1 - 0.95 * smooth(t, MERGE, MERGE + 2.5)) + 0.45 * Math.exp(-Math.pow((t - MERGE - 0.6) / 0.6, 2)));
      flashU.uWhite.value = since > 0 && since < 0.9 ? near * shown * 0.85 * Math.exp(-since * 6) * smooth(since, 0, 0.05) : 0;
      age.value = since;
      dropU.uShow.value = near * shown * (1 - one);
      stoneAt.value.copy(at);
      stoneU.uShow.value = near * shown * (1 - 0.6 * move) * smooth(t, FROM, FROM + 1.5);
      thrownU.uShow.value = near * shown;
      stoneU.uLit.value = since > 0 ? Math.exp(-since * 0.5) : 0;
      stoneU.uPix.value = orbitU.uPix.value = renderer.domElement.height;
      orbitU.uShow.value = ripe * smooth(t, EARTH + 1, EARTH + 4);
      orbitU.uTime.value = t;
      onScreen(young.mesh.position, camera, orbitU.uPivot.value);
      orbitU.uRad.value = young.mesh.scale.x / camera.position.distanceTo(young.mesh.position) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(scene, flat);
      renderer.autoClear = auto;
    },
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
