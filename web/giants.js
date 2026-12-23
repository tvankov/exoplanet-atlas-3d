// Saturn as a globe with fine rings, among the rubble of clumps.js. An artist's picture: nobody has seen it, and Saturn's rings are probably far
// younger than the planet.
import * as THREE from "three";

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
    vec3 o = col*(vec3(1.0,0.9,0.75)*smoothstep(-0.1,0.8,side)*1.35 + vec3(0.09,0.05,0.04))*(0.4+0.6*sqrt(ndv));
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

export function makeGiants(phone) {
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const group = new THREE.Group();
  const laid = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };

  const satU = { uTime: { value: 0 }, uShow: { value: 0 } };
  const saturn = new THREE.Mesh(keep(new THREE.SphereGeometry(1, phone ? 72 : 96, phone ? 48 : 64)), keep(new THREE.ShaderMaterial({ vertexShader: BALL_VERT, fragmentShader: SATURN_FRAG, uniforms: satU, transparent: true })));
  const ringU = { uAt: { value: new THREE.Vector3() }, uR: { value: 0.22 }, uShow: { value: 0 } };
  const ring = new THREE.Mesh(keep(new THREE.RingGeometry(1.28, 2.42, 160, 1)), keep(new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: ringU, ...laid })));
  ring.rotation.x = -Math.PI / 2 - 0.437; // (the plane of the stones in clumps.js)
  ring.renderOrder = 6; // (over the sheet of dust)
  saturn.renderOrder = 2;
  group.add(ring);
  group.add(saturn);

  return {
    group,
    // how far the globe has taken the place of the gathering Saturn
    there: (t) => smooth(t, 12.0, 13.6),
    // satAt: where it is; its radius
    update(t, satAt, RS) {
      const there = this.there(t);
      saturn.visible = there > 0.001;
      saturn.position.copy(satAt);
      saturn.scale.setScalar(RS * (0.85 + 0.15 * there));
      saturn.rotation.set(0, t * 0.06, 0);
      ring.visible = saturn.visible;
      ring.position.copy(satAt);
      ring.scale.copy(saturn.scale);
      saturn.updateMatrixWorld();
      satU.uTime.value = t;
      satU.uShow.value = there;
      ringU.uAt.value.copy(satAt);
      ringU.uR.value = RS;
      ringU.uShow.value = there;
    },
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
