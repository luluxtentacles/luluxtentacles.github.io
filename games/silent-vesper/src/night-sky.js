import * as THREE from 'three';

// One night sky for the whole game. Every scene (world, VCOP, chase, flight,
// roofline, machine arena) and every transition host uses this same camera-centred
// dome, so crossing an area boundary never changes the colour or texture of the
// sky. Deep indigo zenith, thin blue horizon haze, a pale moon and sparse stars.
export const NIGHT_SKY_BG = 0x070c18;

const VERT = `varying vec3 dir;
  void main(){
    dir = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.);
  }`;

const FRAG = `varying vec3 dir;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float star(vec2 p){
    vec2 g = floor(p), f = fract(p);
    float r = hash(g);
    if(r < 0.958) return 0.;
    vec2 c = vec2(hash(g + 3.1), hash(g + 7.7));
    float d = length(f - c);
    return smoothstep(0.075, 0.0, d) * (0.35 + 0.65 * hash(g + 11.3));
  }
  void main(){
    vec3 d = normalize(dir);
    float h = clamp(d.y, -0.2, 1.0);
    vec3 zenith = vec3(0.012, 0.020, 0.050);
    vec3 mid = vec3(0.028, 0.048, 0.105);
    vec3 horizon = vec3(0.072, 0.105, 0.190);
    vec3 col = mix(horizon, mid, smoothstep(-0.02, 0.28, h));
    col = mix(col, zenith, smoothstep(0.24, 0.92, h));
    // moon: a soft pale disc with a cool halo
    vec3 moon = normalize(vec3(-0.52, 0.42, -0.74));
    float md = max(0., dot(d, moon));
    col += vec3(0.10, 0.13, 0.21) * pow(md, 24.0) * 0.85;
    col += vec3(0.85, 0.90, 1.0) * smoothstep(0.99972, 0.99988, md) * 0.85;
    // thin high cloud veil, lit a little by the city and moon
    vec2 p = d.xz / (max(0.08, d.y) + 0.28) * 1.7;
    float veil = noise(p) * 0.6 + noise(p * 2.35 + 4.1) * 0.4;
    veil = smoothstep(0.58, 0.78, veil) * smoothstep(0.02, 0.18, h) * (1.0 - smoothstep(0.55, 0.9, h));
    col = mix(col, vec3(0.085, 0.115, 0.185), veil * 0.45);
    // stars above the horizon, fading through the haze
    vec2 sp = d.xz / (max(0.12, d.y) + 0.3) * 26.0;
    float tw = star(sp) + star(sp * 1.9 + 13.0) * 0.55;
    col += vec3(0.75, 0.82, 0.98) * tw * smoothstep(0.06, 0.34, h);
    // slight under-horizon fill so no black band shows at the dome seam
    col = mix(vec3(0.022, 0.032, 0.062), col, smoothstep(-0.22, 0.0, d.y));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function nightSkyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {},
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.BackSide,
    depthTest: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
}

const DOME_GEO = new THREE.SphereGeometry(900, 40, 24);

export function createNightSkyDome(name = 'night-sky') {
  const mesh = new THREE.Mesh(DOME_GEO, nightSkyMaterial());
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.renderOrder = -10000;
  mesh.userData.nightSky = true;
  return mesh;
}

// True for any sky/backdrop dome or backdrop plane that a scene built itself;
// those are retired in favour of the single night dome.
export function isSceneBackdrop(o) {
  if (!o?.isMesh) return false;
  if (o.name === 'night-sky' || o.name === '360-degree-background' || o.name === 'flight-sky' || o.name === 'transition-background-blend') return true;
  if (o.userData?.keepBackdrop && o.name !== 'continuous-city-foundation' && o.geometry?.type === 'PlaneGeometry') return true;
  return false;
}

export function applyNightSky(scene) {
  if (!scene) return scene;
  scene.background = new THREE.Color(NIGHT_SKY_BG);
  scene.backgroundIntensity = 1;
  let dome = scene.getObjectByName('night-sky');
  if (!dome) {
    dome = createNightSkyDome();
    scene.add(dome);
  }
  dome.visible = true;
  scene.traverse((o) => {
    if (!o?.isMesh) return;
    if (o.name === 'night-sky' || o.name === 'transition-background-blend') return;
    if (o.name === '360-degree-background' || o.name === 'flight-sky') { o.visible = false; return; }
    if (o.userData?.keepBackdrop && o.name !== 'continuous-city-foundation' && o.geometry?.type === 'PlaneGeometry') o.visible = false;
  });
  return scene;
}
