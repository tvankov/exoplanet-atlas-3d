// the giants in their disk: a flat sheet of streaked dust round the young Sun, wound into whirls where Jupiter and Saturn draw their
// food from it, and Saturn as a globe with fine rings. An artist's picture: nobody has seen it, and Saturn's rings are probably far
// younger than the planet.
import * as THREE from "three";

const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

const NOISE = `
  float hash(vec3 p){ p = fract(p*0.3183099+vec3(0.1,0.2,0.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

const DISK_VERT = `varying vec3 vPos; void main(){ vec4 p = modelMatrix*vec4(position,1.0); vPos = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`;
const DISK_FRAG = `
  precision highp float;
  varying vec3 vPos;
  uniform float uTime, uShow, uRJ, uRS;
  uniform vec3 uJ, uS;
  ${NOISE}
  // how the dust winds round a planet that feeds on it: two arms, and a bright heap close by
  vec2 whirl(vec2 p, vec2 at, float R){
    vec2 q = p - at; float d = length(q)/R; float a = atan(q.y,q.x);
    float n = noise(vec3(q*9.0, uTime*0.05));
    float arm = pow(0.5+0.5*sin(a*2.0 + log(d+0.2)*7.0 - uTime*0.35 + n*2.2), 3.0);
    float near = exp(-max(d-1.0,0.0)*0.75);
    return vec2(arm*near, exp(-pow((d-1.5)/0.75,2.0)));
  }
  void main(){
    vec2 p = vPos.xz;
    float r = length(p);
    if(r > 6.2 || r < 0.34) discard;
    float a = atan(p.y,p.x) - uTime*0.06/pow(max(r,0.4),1.5);
    vec2 c = vec2(cos(a), sin(a));
    // long streaks round the Sun: many across, few along
    float s1 = noise(vec3(c*2.0, r*7.0)), s2 = noise(vec3(c*5.0+3.0, r*19.0)), s3 = noise(vec3(c*13.0+7.0, r*47.0));
    float streak = s1*0.5 + s2*0.32 + s3*0.18;
    float dens = smoothstep(0.22,0.78,streak);
    // the giants have cleared their lanes
    float rj = length(uJ.xz), rs = length(uS.xz);
    dens *= 1.0 - 0.55*exp(-pow((r-rj)/0.17,2.0)) - 0.5*exp(-pow((r-rs)/0.15,2.0));
    vec2 wj = whirl(p, uJ.xz, uRJ), ws = whirl(p, uS.xz, uRS);
    float warm = wj.x*0.9 + wj.y*0.8 + ws.x*0.35;
    dens = clamp(dens + wj.x*0.55*s2*1.6 + wj.y*0.5*s1 + ws.x*0.3*s2, 0.0, 1.0);
    float sunlit = 1.0/(0.55+r*0.3);
    vec3 col = mix(vec3(0.11,0.062,0.036), vec3(0.66,0.40,0.20), smoothstep(0.1,0.95,dens)) * (0.42+sunlit);
    col += vec3(1.0,0.52,0.18)*warm*dens*0.5 + vec3(1.0,0.62,0.25)*exp(-(r-0.34)*3.2)*1.2;
    // grains that catch the light
    float g = step(0.985, hash(vec3(floor(vec2(a*r*160.0, r*190.0)), 1.0)));
    col += vec3(1.0,0.75,0.45)*g*sunlit*dens;
    float alpha = (0.34 + 0.6*dens) * (1.0-smoothstep(4.4,6.2,r)) * smoothstep(0.34,0.6,r) * uShow;
    // thinner right against a planet, so that the sheet does not cut it with a hard line
    alpha *= mix(0.45, 1.0, smoothstep(1.0, 1.7, min(length(p-uJ.xz)/uRJ, length(p-uS.xz)/uRS) + (s2-0.5)*0.9));
    gl_FragColor = vec4(col*alpha, alpha);
  }`;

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

  const diskU = { uTime: { value: 0 }, uShow: { value: 0 }, uRJ: { value: 0.27 }, uRS: { value: 0.22 }, uJ: { value: new THREE.Vector3(2, 0, 0) }, uS: { value: new THREE.Vector3(-2.6, 0, 0) } };
  const disk = new THREE.Mesh(keep(new THREE.PlaneGeometry(12.6, 12.6)), keep(new THREE.ShaderMaterial({ vertexShader: DISK_VERT, fragmentShader: DISK_FRAG, uniforms: diskU, ...laid })));
  disk.rotation.x = -Math.PI / 2;
  disk.renderOrder = 4;
  group.add(disk);

  const satU = { uTime: { value: 0 }, uShow: { value: 0 } };
  const saturn = new THREE.Mesh(keep(new THREE.SphereGeometry(1, phone ? 72 : 96, phone ? 48 : 64)), keep(new THREE.ShaderMaterial({ vertexShader: BALL_VERT, fragmentShader: SATURN_FRAG, uniforms: satU, transparent: true })));
  const ringU = { uAt: { value: new THREE.Vector3() }, uR: { value: 0.22 }, uShow: { value: 0 } };
  const ring = new THREE.Mesh(keep(new THREE.RingGeometry(1.28, 2.42, 160, 1)), keep(new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: ringU, ...laid })));
  ring.rotation.x = -Math.PI / 2 + 0.14;
  ring.rotation.y = 0.1;
  ring.renderOrder = 6; // (over the sheet of dust)
  saturn.renderOrder = 2;
  saturn.add(ring);
  group.add(saturn);

  return {
    group,
    // how far the globe has taken the place of the gathering Saturn
    there: (t) => smooth(t, 12.0, 13.6),
    // jupAt, satAt: where the two are; their radii
    update(t, jupAt, RJ, satAt, RS) {
      const show = smooth(t, 10.6, 13.6) * (1 - smooth(t, 27.0, 29.6));
      diskU.uTime.value = t;
      diskU.uShow.value = show;
      diskU.uJ.value.copy(jupAt);
      diskU.uS.value.copy(satAt);
      diskU.uRJ.value = RJ;
      diskU.uRS.value = RS;
      disk.position.y = -RJ * 0.42; // (a little under their middles: they lie half in it)
      disk.visible = show > 0.001;
      const there = this.there(t);
      saturn.visible = there > 0.001;
      saturn.position.copy(satAt);
      saturn.scale.setScalar(RS * (0.85 + 0.15 * there));
      saturn.rotation.set(0, t * 0.06, 0.12);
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
