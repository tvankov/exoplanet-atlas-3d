// Saturn as a globe with fine rings, among the rubble of clumps.js. An artist's picture: nobody has seen it, and Saturn's rings are probably far
// younger than the planet.
import * as THREE from "three";
import { makeBurst } from "./burst.js";

const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

const NOISE = `
  float hash(vec3 p){ p = fract(p*0.3183099+vec3(0.1,0.2,0.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

const BALL_VERT = `
  varying vec3 vObj, vPos, vN;
  void main(){ vObj = normalize(position); vN = normalize(mat3(modelMatrix)*vObj); vec4 p = modelMatrix*vec4(position,1.0); vPos = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`;
const SATURN_FRAG = `
  precision highp float;
  varying vec3 vObj, vPos, vN;
  uniform float uTime, uShow;
  ${NOISE}
  void main(){
    vec3 n = normalize(vObj), N = normalize(vN), L = normalize(-vPos), V = normalize(cameraPosition-vPos);
    float y = n.y + (noise(n*vec3(3.0,9.0,3.0)+uTime*0.02)-0.5)*0.07;
    float band = sin(y*23.0)*0.5 + sin(y*51.0+1.3)*0.22 + sin(y*9.0+0.4)*0.4;
    vec3 col = mix(vec3(0.46,0.26,0.11), vec3(0.93,0.70,0.38), smoothstep(-0.6,0.3,band));
    col = mix(col, vec3(1.0,0.87,0.62), smoothstep(0.35,0.9,band));
    col *= 0.9 + 0.2*noise(n*vec3(8.0,40.0,8.0));
    col = mix(col, vec3(0.33,0.22,0.14), smoothstep(0.72,0.98,abs(n.y)));
    float side = dot(N,L), ndv = max(dot(N,V),0.0);
    vec3 o = col*(vec3(1.0,0.9,0.75)*smoothstep(-0.1,0.8,side)*1.35 + vec3(0.34,0.23,0.16))*(0.4+0.6*sqrt(ndv)); // (the glowing dust about it lights its night side a little)
    o += vec3(0.9,0.55,0.25)*pow(1.0-ndv,3.0)*smoothstep(-0.2,0.5,side)*0.7;
    gl_FragColor = vec4(o, uShow);
  }`;
const RING_VERT = `
  varying vec3 vPos; varying vec2 vLocal;
  void main(){ vLocal = position.xy; vec4 p = modelMatrix*vec4(position,1.0); vPos = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`;
const RING_FRAG = `
  precision highp float;
  varying vec3 vPos; varying vec2 vLocal;
  uniform vec3 uAt;
  uniform float uR, uShow;
  ${NOISE}
  void main(){
    float r = length(vLocal);   // (in radii of the planet)
    float fine = noise(vec3(r*38.0, 0.3, 0.7))*0.55 + noise(vec3(r*120.0, 1.7, 0.2))*0.45;
    float body = smoothstep(1.28,1.38,r)*(1.0-smoothstep(2.3,2.42,r));
    float gap = 1.0 - 0.85*exp(-pow((r-1.93)/0.035,2.0)) - 0.55*exp(-pow((r-2.2)/0.018,2.0));
    float alpha = body*gap*smoothstep(0.12,0.85,fine)*mix(0.45,1.0,smoothstep(1.45,1.7,r));
    vec3 col = mix(vec3(0.55,0.40,0.26), vec3(1.0,0.88,0.68), smoothstep(0.3,0.8,fine));
    // the planet's shadow across the ring
    vec3 L = normalize(-vPos), oc = vPos-uAt; float b = dot(oc,L), h = b*b-dot(oc,oc)+uR*uR;
    float shade = (h>0.0 && -b>0.0) ? 0.18 : 1.0;
    float a = alpha*uShow*0.92;
    gl_FragColor = vec4(col*shade*1.15*a, a);
  }`;

// now and then two stones of the ring run into each other: they come together, a flash, and glowing splinters fly. All reckoned from the
// time alone, in the plane of the stones of clumps.js.
const CRASH_VERT = `
  uniform float uTime, uR, uPix, uShow;
  uniform vec3 uAt;
  attribute vec4 aSeed; // which place of crashing, which part (0 the flash, 1 and 2 the two stones, 3 a splinter), two chances
  varying vec3 vC;
  varying float vSoft;
  float chance(float n){ return fract(sin(n*91.7)*43758.5453); }
  void main(){
    float every = 3.4 + 0.7*aSeed.x;
    float run = (uTime + aSeed.x*0.61)/every, turn = floor(run), since = fract(run)*every - 0.5;
    float key = aSeed.x*17.0 + turn;
    float a = chance(key)*6.2832, r = 1.5 + chance(key+3.0)*0.95;
    a += uTime*0.2/pow(r, 1.5);
    vec3 p = vec3(cos(a)*r, sin(a)*r*0.42, -sin(a)*r*0.9);
    vec3 way = normalize(vec3(chance(key+7.0)-0.5, (chance(key+11.0)-0.5)*0.5, chance(key+13.0)-0.5));
    float size = 0.0, age = max(since, 0.0);
    vSoft = 0.0; vC = vec3(0.0);
    if(aSeed.y < 0.5){        // the flash
      if(since > 0.0){ size = 0.26*(0.4+age*2.2); vSoft = 1.0; vC = mix(vec3(1.0,0.96,0.85), vec3(1.0,0.45,0.1), clamp(age*3.0,0.0,1.0))*exp(-age*6.0)*0.9; }
    } else if(aSeed.y < 2.5){ // the two stones, before they meet
      if(since < 0.0){ p += way*(aSeed.y < 1.5 ? 1.0 : -1.0)*(-since)*0.55; size = 0.045; vC = vec3(0.75,0.62,0.48)*smoothstep(-0.5,-0.3,since); }
    } else if(since > 0.0){   // splinters
      vec3 d = normalize(vec3(chance(key+aSeed.z*31.0)-0.5, (chance(key+aSeed.w*57.0)-0.5)*0.7, chance(key+aSeed.z*77.0+aSeed.w)-0.5));
      p += d*(0.12+0.5*aSeed.w)*(1.0-exp(-age*3.0))*0.75;
      size = 0.015+0.018*aSeed.z;
      vC = mix(vec3(1.0,0.82,0.45), vec3(0.75,0.16,0.02), clamp(age*1.6,0.0,1.0))*(1.0-smoothstep(0.45,1.0,age))*1.3;
    }
    vec4 mv = viewMatrix*vec4(uAt + p*uR, 1.0);
    vC *= uShow;
    gl_PointSize = size*uR*uPix*1.37/max(-mv.z, 0.01);
    gl_Position = projectionMatrix*mv;
  }`;
const CRASH_FRAG = `
  precision highp float;
  varying vec3 vC; varying float vSoft;
  void main(){
    float d = length(gl_PointCoord - 0.5)*2.0;
    float f = vSoft > 0.5 ? exp(-d*d*10.0) + pow(max(0.0,1.0-d),2.0)*0.4 : 1.0 - smoothstep(0.55, 1.0, d);
    gl_FragColor = vec4(vC*f, 1.0);
  }`;

export function makeGiants(phone) {
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const group = new THREE.Group();
  const laid = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };

  const satU = { uTime: { value: 0 }, uShow: { value: 0 } };
  const saturn = new THREE.Mesh(keep(new THREE.SphereGeometry(1, phone ? 72 : 96, phone ? 48 : 64)), keep(new THREE.ShaderMaterial({ vertexShader: BALL_VERT, fragmentShader: SATURN_FRAG, uniforms: satU, transparent: true })));
  const ringU = { uAt: { value: new THREE.Vector3() }, uR: { value: 0.22 }, uShow: { value: 0 } };
  const ring = new THREE.Mesh(keep(new THREE.RingGeometry(1.28, 2.42, 160, 1)), keep(new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: ringU, ...laid })));
  ring.rotation.x = -Math.PI / 2 + 0.437; // (the plane of the stones in clumps.js)
  ring.renderOrder = 6; // (over the sheet of dust)
  saturn.renderOrder = 2;
  group.add(ring);
  group.add(saturn);

  const crashU = { uTime: { value: 0 }, uR: ringU.uR, uPix: { value: 800 }, uShow: { value: 0 }, uAt: ringU.uAt };
  {
    const PLACES = 4, PIECES = phone ? 22 : 34, seed = [];
    let n = 7;
    const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < PLACES; i++) for (let k = 0; k < PIECES + 3; k++) seed.push(i, Math.min(k, 3), rnd(), rnd());
    const geo = keep(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((seed.length / 4) * 3), 3));
    geo.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 4));
    const crashes = new THREE.Points(geo, keep(new THREE.ShaderMaterial({ vertexShader: CRASH_VERT, fragmentShader: CRASH_FRAG, uniforms: crashU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    crashes.frustumCulled = false;
    crashes.renderOrder = 7;
    group.add(crashes);
  }

  // every ten seconds a greater one, on the near side of the ring, the first while we stand at Saturn
  const burst = makeBurst(phone ? { fire: 30, smoke: 75, sparks: 90, long: 4.5 } : { fire: 44, smoke: 110, sparks: 150, long: 4.5 });
  group.add(burst.points);
  trash.push(burst);
  const burstAt = new THREE.Vector3(), out = new THREE.Vector3();
  let turnOf = null, angle = 0;

  return {
    group,
    // how far the globe has taken the place of the gathering Saturn
    there: (t) => (t >= 9.5 ? 1 : 0), // (it takes over inside the flash of the Sun catching)
    // satAt: where it is; its radius
    update(t, satAt, RS, pix, eye, real = t, left = 1) { // (real: the time that does not slow, for the burst; left: how wild it still is)
      const run = (real - 25.5) / 10, turn = Math.floor(run), age = (run - turn) * 10;
      if (turn !== turnOf && eye) {
        turnOf = turn;
        // (in the plane of the ring, towards the watcher, a little to one side; then it stays where it went off)
        out.copy(eye).sub(satAt);
        angle = Math.atan2(0.42 * out.y - 0.9 * out.z, out.x) + Math.sin(turn * 12.9898 + 4.1) * 0.6;
      }
      burstAt.set(Math.cos(angle), Math.sin(angle) * 0.42, -Math.sin(angle) * 0.9).multiplyScalar(RS * 1.95).add(satAt);
      out.copy(burstAt).sub(satAt).normalize();
      out.y += 0.7;
      burstAt.y += RS * 0.12;
      burst.update(t >= 13 && left > 0.75 ? age : -1, burstAt, RS * 0.304, out.normalize(), pix);
      crashU.uTime.value = t;
      crashU.uPix.value = pix;
      const there = this.there(t);
      saturn.visible = there > 0.001;
      saturn.position.copy(satAt);
      saturn.scale.setScalar(RS);
      saturn.rotation.set(0, Math.PI + t * 0.06, 0);
      ring.visible = saturn.visible;
      ring.position.copy(satAt);
      ring.scale.copy(saturn.scale);
      saturn.updateMatrixWorld();
      satU.uTime.value = t;
      satU.uShow.value = there;
      ringU.uAt.value.copy(satAt);
      ringU.uR.value = RS;
      ringU.uShow.value = there;
      crashU.uShow.value = there * left;
    },
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
