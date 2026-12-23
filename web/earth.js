// the young molten Earth at the end of the scene: a real globe lit by its Sun. Its surface (rock, height, lava) is far too rich to reckon
// anew every frame, so it is worked out once, as maps of the whole globe, in small pieces while the scene begins. A ring of rubble goes
// round it. An artist's picture.
import * as THREE from "three";

const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
// it becomes a globe while the camera is still at Saturn
const EARTH = 27.0;
const BAKE_VERT = `in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`;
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
void main(){
  if(true){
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

export function makeEarth(renderer, phone) {
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const bake = keep(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: BAKE_VERT, fragmentShader: BAKE_FRAG, uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uPart: { value: 0 }, uOct: { value: 5 }, uCorners: { value: 8 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending }));
  const bakeScene = new THREE.Scene();
  const bakeQuad = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), bake);
  bakeQuad.frustumCulled = false;
  bakeScene.add(bakeQuad);

  // the maps of the globe: rock and height; lava and seas
  const wide = phone ? 1536 : 2048;
  const target = () => keep(new THREE.WebGLRenderTarget(wide, wide / 2, { depthBuffer: false, type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping }));
  const maps = [target(), target()];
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

  // the globe, to be put into the scene
  const sunAt = new THREE.Vector3(), fill = new THREE.Vector3();
  const u = { uRock: { value: maps[0].texture }, uLava: { value: maps[1].texture }, uTexel: { value: new THREE.Vector2(1 / wide, 2 / wide) }, uSun: { value: sunAt }, uFill: { value: fill }, uHit: { value: new THREE.Vector3(0, 1, 0) }, uTime: { value: 0 }, uCool: { value: 0.6 }, uWound: { value: 0 }, uShow: { value: 0 } };
  const globe = new THREE.Mesh(keep(new THREE.SphereGeometry(1, phone ? 96 : 128, phone ? 64 : 96)), keep(new THREE.ShaderMaterial({ vertexShader: BALL_VERT, fragmentShader: BALL_FRAG, uniforms: u })));
  globe.add(new THREE.Mesh(keep(new THREE.SphereGeometry(1.26, 48, 32)), keep(new THREE.ShaderMaterial({ vertexShader: AIR_VERT, fragmentShader: AIR_FRAG, uniforms: { uSun: u.uSun, uShow: u.uShow }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))));
  globe.visible = false;

  // the ring of rubble, laid over the picture where the globe stands in it
  const scene = new THREE.Scene();
  const aspect = { value: 1 };
  const orbitU = { uTime: { value: 0 }, uAspect: aspect, uPix: { value: 800 }, uRad: { value: 0.2 }, uPivot: { value: new THREE.Vector2() }, uShow: { value: 0 }, uLit: { value: 0.5 } };
  {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const n = phone ? 200 : 300, s = new Float32Array(n * 4), geo = keep(new THREE.BufferGeometry());
    for (let i = 0; i < n; i++) s.set([rnd() * 6.2832, 1.18 + 0.75 * rnd() ** 1.4, 0.003 + 0.014 * rnd() ** 4, rnd()], i * 4);
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(s, 4));
    const ring = new THREE.Points(geo, keep(new THREE.ShaderMaterial({ vertexShader: ORBIT_VERT, fragmentShader: STONE_FRAG, uniforms: orbitU, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })));
    ring.frustumCulled = false;
    scene.add(ring);
  }

  const right = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3(), v = new THREE.Vector3();
  let shown = 0;

  return {
    group: globe,
    get left() {
      return part >= maps.length ? 0 : (maps.length - part) * COLS * ROWS - tile;
    },
    // a few pieces of the maps each frame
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
    // how far the globe has taken the place of the gathering Earth
    there: (t) => (part >= maps.length ? smooth(t, EARTH, EARTH + 0.8) : 0),
    // put it where it belongs, the camera already set
    place(t, at, R, camera, sun) {
      shown = this.there(t);
      globe.visible = shown > 0.001;
      camera.matrixWorld.extractBasis(right, up, back);
      sunAt.copy(sun);
      fill.set(0, 0, 0).addScaledVector(right, -0.7).addScaledVector(up, 0.25).addScaledVector(back, 0.6).normalize();
      globe.position.copy(at);
      globe.scale.setScalar(R);
      globe.rotation.set(0.25, 1.9 + t * 0.045, 0.1);
      u.uTime.value = t;
      u.uShow.value = shown;
    },
    // and the rubble over the picture
    draw(t, camera) {
      if (shown <= 0) return;
      aspect.value = camera.aspect;
      camera.updateMatrixWorld();
      v.copy(globe.position).project(camera);
      orbitU.uPivot.value.set((v.x * camera.aspect) / 2, v.y / 2);
      orbitU.uRad.value = globe.scale.x / camera.position.distanceTo(globe.position) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      orbitU.uPix.value = renderer.domElement.height;
      orbitU.uShow.value = shown * smooth(t, EARTH + 1, EARTH + 4);
      orbitU.uTime.value = t;
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(scene, flat);
      renderer.autoClear = auto;
    },
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
