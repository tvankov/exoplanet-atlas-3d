// the moment the Sun catches: a flash, a shell of light that rushes out past the watcher, a bright front running through the disk with
// sparks on it, and one world after the other lighting up as it is reached. A picture for the eye: a real star does not catch with one
// blow, its wind takes millions of years to clear the gas.
import * as THREE from "three";

export const IGNITE_AT = 9.5;
const LAST = 3.4; // seconds the whole of it takes

const NOISE = `
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 x){ vec2 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }`;

const FRONT_VERT = `varying vec3 vP; void main(){ vec4 p = modelMatrix*vec4(position,1.0); vP = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`;
const FRONT_FRAG = `
  precision highp float;
  varying vec3 vP;
  uniform float uFront, uShow, uTime;
  ${NOISE}
  void main(){
    float r = length(vP.xz), a = atan(vP.z, vP.x);
    vec2 c = vec2(cos(a), sin(a));
    float rag = (noise(c*7.0 + r*2.0 - uTime) - 0.5)*0.55 + (noise(c*23.0 + uTime*2.0) - 0.5)*0.2;
    float d = r - uFront + rag;
    float edge = exp(-d*d/0.045);
    float trail = d < 0.0 ? exp(d*2.6) * (0.25 + 0.75*noise(c*31.0 + vec2(r*9.0 - uTime*5.0, 0.0))) : 0.0;
    vec3 col = vec3(1.0,0.82,0.55)*edge*(0.3 + 0.9*noise(c*17.0 + vec2(r*6.0 - uTime*3.0, 0.0))) + vec3(1.0,0.45,0.1)*trail*0.55;
    gl_FragColor = vec4(col*uShow*smoothstep(0.25,0.45,r), 1.0);
  }`;

const SHELL_VERT = `varying vec3 vN, vV; void main(){ vec4 p = modelMatrix*vec4(position,1.0); vN = normalize(mat3(modelMatrix)*normal); vV = cameraPosition - p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`;
const SHELL_FRAG = `
  precision highp float;
  varying vec3 vN, vV;
  uniform float uShow;
  void main(){
    float side = abs(dot(normalize(vN), normalize(vV)));
    float rim = pow(1.0 - side, 2.6);
    gl_FragColor = vec4(mix(vec3(1.0,0.5,0.15), vec3(0.8,0.9,1.0), rim*rim)*rim*uShow, 1.0);
  }`;

const SPARK_VERT = `
  uniform float uFront, uShow, uPix;
  attribute vec4 aSeed; // angle, how far behind the front, height, size
  varying vec3 vC;
  void main(){
    float r = max(uFront - aSeed.y, 0.3);
    vec3 p = vec3(cos(aSeed.x)*r, aSeed.z*(0.05 + 0.12*r), sin(aSeed.x)*r);
    vec4 mv = viewMatrix*vec4(p,1.0);
    vC = mix(vec3(1.0,0.95,0.8), vec3(1.0,0.4,0.08), clamp(aSeed.y*1.4,0.0,1.0)) * uShow * step(0.31, uFront - aSeed.y);
    gl_PointSize = min(aSeed.w*uPix/max(-mv.z, 0.05), uPix*0.02);
    gl_Position = projectionMatrix*mv;
  }`;
// the worlds as the front reaches them: a sudden bright heart that dies down to a warm glow
const HIT_VERT = `
  uniform float uFront, uShow, uPix;
  uniform vec3 uAt[8];
  attribute float aWorld;
  varying vec3 vC;
  void main(){
    vec3 p = uAt[int(aWorld + 0.5)];
    float past = uFront - length(p.xz);
    float lit = past > 0.0 ? exp(-past*1.7) : 0.0;
    vec4 mv = viewMatrix*vec4(p,1.0);
    vC = mix(vec3(1.0,0.55,0.2), vec3(1.0,0.95,0.85), lit)*lit*uShow*1.4;
    gl_PointSize = min((0.25 + 0.45*lit)*uPix*1.37/max(-mv.z, 0.05), uPix*0.3);
    gl_Position = projectionMatrix*mv;
  }`;
const DOT_FRAG = `precision highp float; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5)*2.0; gl_FragColor = vec4(vC*pow(max(0.0, 1.0-d), 1.6), 1.0); }`;

const FLASH_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FLASH_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform vec2 uAt;
  uniform float uShow, uAspect;
  void main(){
    float d = length((vUv - uAt)*vec2(uAspect, 1.0));
    vec3 col = vec3(1.0,0.93,0.8)*(0.45 + 0.8*exp(-d*d*9.0));
    col += vec3(0.6,0.75,1.0)*exp(-pow((vUv.y-uAt.y)*90.0, 2.0))*exp(-abs(vUv.x-uAt.x)*2.0); // (the streak a lens draws)
    gl_FragColor = vec4(col*uShow, 1.0);
  }`;

export function makeIgnition(phone) {
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const u = { uFront: { value: 0 }, uShow: { value: 0 }, uTime: { value: 0 }, uPix: { value: 800 }, uAt: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) } };
  const group = new THREE.Group();
  group.visible = false;
  const add = (o) => ((o.frustumCulled = false), (o.renderOrder = 8), group.add(o), o);
  const mat = (vertexShader, fragmentShader, uniforms, more) => keep(new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...glow, ...more }));

  const front = add(new THREE.Mesh(keep(new THREE.PlaneGeometry(13, 13)), mat(FRONT_VERT, FRONT_FRAG, u, { side: THREE.DoubleSide })));
  front.rotation.x = -Math.PI / 2;
  const shellU = { uShow: { value: 0 } };
  const shell = add(new THREE.Mesh(keep(new THREE.SphereGeometry(1, 48, 32)), mat(SHELL_VERT, SHELL_FRAG, shellU, { side: THREE.DoubleSide })));
  {
    let s = 11;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const n = phone ? 1400 : 2600, seed = new Float32Array(n * 4), geo = keep(new THREE.BufferGeometry());
    for (let i = 0; i < n; i++) seed.set([rnd() * 6.2832, rnd() ** 2 * 0.8, (rnd() - 0.5) * 2, 0.006 + rnd() ** 3 * 0.022], i * 4);
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    add(new THREE.Points(geo, mat(SPARK_VERT, DOT_FRAG, u)));
    const hits = keep(new THREE.BufferGeometry());
    hits.setAttribute("position", new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
    hits.setAttribute("aWorld", new THREE.BufferAttribute(new Float32Array([0, 1, 2, 3, 4, 5, 6, 7]), 1));
    add(new THREE.Points(hits, mat(HIT_VERT, DOT_FRAG, u, { depthTest: false })));
  }

  // the flash over the whole picture
  const flashU = { uAt: { value: new THREE.Vector2(0.5, 0.5) }, uShow: { value: 0 }, uAspect: { value: 1 } };
  const overlay = new THREE.Scene();
  const quad = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), mat(FLASH_VERT, FLASH_FRAG, flashU, { depthTest: false }));
  quad.frustumCulled = false;
  overlay.add(quad);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const v = new THREE.Vector3();
  let flashing = 0;

  return {
    group,
    warm: (renderer) => renderer.compileAsync(overlay, flat).catch(() => {}),
    // places: where the worlds are
    update(t, places, camera, pix) {
      const s = t - IGNITE_AT, on = s > 0 && s < LAST;
      group.visible = on;
      flashing = on ? Math.exp(-s * 4.5) * Math.min(1, s * 25) * 0.95 : 0;
      if (!on) return;
      const F = 0.3 + 2.3 * s, fade = 1 - THREE.MathUtils.smoothstep(s, LAST - 1.4, LAST);
      u.uFront.value = F;
      u.uShow.value = fade;
      u.uTime.value = t;
      u.uPix.value = pix;
      places.forEach((p, i) => i < 8 && u.uAt.value[i].copy(p));
      shell.scale.setScalar(F);
      // (gone before the watcher is deep inside it)
      shellU.uShow.value = fade * Math.exp(-s * 0.9) * 2.2;
      v.set(0, 0, 0).project(camera);
      flashU.uAt.value.set((v.x + 1) / 2, (v.y + 1) / 2);
      flashU.uAspect.value = camera.aspect;
    },
    draw(renderer) {
      if (flashing < 0.004) return;
      flashU.uShow.value = flashing;
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(overlay, flat);
      renderer.autoClear = auto;
    },
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
