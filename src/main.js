import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Pictures only. Nothing on this page contains the app's effect code, so there is nothing to copy.
const SCREENS = [
  '/screens/01-home.jpg',
  '/screens/02-cut.jpg',
  '/screens/03-effects.jpg',
  '/screens/04-texture.jpg',
  '/screens/05-export.jpg',
];

// Model size (from the glTF): 7.27 wide, 14.74 tall, front glass at z = 0.39 before the +0.17 centring shift.
const MODEL_H = 14.74;
const GLASS = { w: 6.48, h: 14.06, z: 0.575, r: 0.95 };

const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(30, 1, 1, 160);
camera.position.set(0, 0, 48);

const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-8, 10, 14); scene.add(key);
const rim = new THREE.DirectionalLight(0xc8ff2e, 3.0); rim.position.set(10, -4, -10); scene.add(rim);

const rig = new THREE.Group();        // everything the scroll moves
scene.add(rig);

// Acid halftone sun behind the phone: solid in the middle, breaking into dots toward the edge.
const sun = new THREE.Mesh(
  new THREE.PlaneGeometry(25, 25),
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { uT: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uT;
      void main(){
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = 0.42 + uT;
        vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p * 21.0;
        float d = length(fract(q) - 0.5);
        float rad = 0.78 * (1.0 - smoothstep(0.10, 0.92, r));
        float m = 1.0 - smoothstep(rad - 0.035, rad + 0.035, d);
        gl_FragColor = vec4(vec3(0.784, 1.0, 0.18), m);
        #include <colorspace_fragment>
      }`,
  })
);
// The sun lives in its own scene and is drawn first, then the depth buffer is cleared, so the
// phone always sits on top of it, even while it spins through the sun's plane.
const bgScene = new THREE.Scene();
bgScene.add(sun);
renderer.autoClear = false;

// --- screen textures -------------------------------------------------------------------------
const blank = new THREE.DataTexture(new Uint8Array([11, 11, 10, 255]), 1, 1);
blank.colorSpace = THREE.SRGBColorSpace; blank.needsUpdate = true;
const loader = new THREE.TextureLoader();
const textures = SCREENS.map(() => blank);
SCREENS.forEach((src, i) => loader.load(src, t => {
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  textures[i] = t;
  if (i === Math.round(state.screen)) setScreen();
}));

const screenMat = new THREE.ShaderMaterial({
  transparent: true,
  uniforms: {
    uA: { value: blank }, uB: { value: blank }, uMix: { value: 0 },
    uSize: { value: new THREE.Vector2(GLASS.w, GLASS.h) }, uR: { value: GLASS.r },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D uA; uniform sampler2D uB; uniform float uMix; uniform vec2 uSize; uniform float uR;
    varying vec2 vUv;
    float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r; }
    void main(){
      vec2 p = (vUv - 0.5) * uSize;
      float d = box(p, uSize * 0.5, uR);
      float a = 1.0 - smoothstep(-0.02, 0.02, d);
      vec4 c = mix(texture2D(uA, vUv), texture2D(uB, vUv), uMix);
      gl_FragColor = vec4(c.rgb, a);
      #include <colorspace_fragment>
    }`,
});
const screen = new THREE.Mesh(new THREE.PlaneGeometry(GLASS.w, GLASS.h), screenMat);
screen.position.z = GLASS.z;
rig.add(screen);

// --- the phone -------------------------------------------------------------------------------
let ready = false;
new GLTFLoader().load('/model/scene.gltf', gltf => {
  const m = gltf.scene;
  m.position.z = 0.17;                // centre the thickness on the rig origin
  m.traverse(o => {
    if (!o.isMesh) return;
    const mat = o.material;
    // The free model is teal. Pull the frame to graphite so it sits in the black and acid-green palette.
    if (mat.color && mat.color.g > mat.color.r * 1.5) mat.color.set(0x2b2c2a);
  });
  rig.add(m);
  ready = true;
  document.getElementById('loader').classList.add('done');
  render();
});

// --- scroll story ----------------------------------------------------------------------------
// Positions are fractions of the visible width/height (-1..1), so they hold on any screen shape.
const BEATS = [
  // nx/ny: desktop position. pny: portrait (phone) vertical position. s: scale. ry/rx/rz: rotation in radians.
  { nx:  0.52, ny: -0.03, pny: -0.27, s: 0.92, ry: -0.50, rx:  0.08, rz:  0.05, screen: 0 },
  { nx: -0.50, ny:  0.00, pny: -0.27, s: 1.00, ry:  0.55, rx:  0.04, rz: -0.04, screen: 1 },
  { nx:  0.46, ny: -0.22, pny: -0.30, s: 1.65, ry: -0.28, rx: -0.10, rz:  0.03, screen: 2 },
  { nx: -0.50, ny:  0.00, pny: -0.27, s: 1.05, ry: Math.PI * 2 + 0.35, rx: 0.00, rz: 0.06, screen: 3 },
  { nx:  0.50, ny:  0.00, pny: -0.27, s: 1.05, ry: Math.PI * 2 - 0.30, rx: 0.06, rz: -0.10, screen: 4 },
  { nx:  0.00, ny:  0.48, pny:  0.24, s: 0.48, ry: Math.PI * 4, rx: 0.00, rz: 0.00, screen: 0 },
];

const state = { ...BEATS[0] };
const copies = [...document.querySelectorAll('.copy')];
const bar = document.querySelector('.endbar');

// Keep the last section clear of the bar: CSS reads --endbar-h.
function measureBar() { document.documentElement.style.setProperty('--endbar-h', bar.offsetHeight + 'px'); }
measureBar();
window.addEventListener('resize', measureBar);

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const tl = gsap.timeline({
  defaults: { ease: 'power2.inOut' },
  scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: reduce ? true : 0.8 },
});

gsap.set(copies, { autoAlpha: 0 });
gsap.set(copies[0], { autoAlpha: 1 });
gsap.set(bar, { autoAlpha: 0 });
BEATS.forEach((b, i) => {
  if (i > 0) {
    const t = tl.duration();
    tl.to(copies[i - 1], { autoAlpha: 0, y: -24, duration: 0.35, ease: 'power1.in' }, t);
    tl.to(state, { nx: b.nx, ny: b.ny, pny: b.pny, s: b.s, ry: b.ry, rx: b.rx, rz: b.rz, duration: 1.2 }, t);
    tl.to(state, { screen: b.screen, duration: 1.2, ease: 'power3.inOut' }, t);
    tl.fromTo(copies[i], { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power1.out' }, t + 0.8);
    if (i === BEATS.length - 1) tl.fromTo(bar, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power1.out' }, t + 0.8);   // end bar fades in with the last section
  }
  tl.to({}, { duration: 0.9 });      // hold so the text can be read
});
tl.to(copies[BEATS.length - 1], { autoAlpha: 1, duration: 0.01 });  // last copy stays up

function setScreen() {
  const f = Math.max(0, Math.min(SCREENS.length - 1, state.screen));
  const a = Math.floor(f), b = Math.min(a + 1, SCREENS.length - 1);
  // BEATS 5 returns to screen 0: blend directly between the two integer neighbours
  screenMat.uniforms.uA.value = textures[a];
  screenMat.uniforms.uB.value = textures[b];
  screenMat.uniforms.uMix.value = f - a;
}

// --- render ----------------------------------------------------------------------------------
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
window.addEventListener('pointermove', e => {
  mouse.tx = (e.clientX / innerWidth - 0.5) * 2;
  mouse.ty = (e.clientY / innerHeight - 0.5) * 2;
});

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', () => { resize(); render(); });
resize();

function render(time = 0) {
  if (!ready) return;
  const aspect = camera.aspect;
  const portrait = aspect < 0.8;
  const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const visW = visH * aspect;

  mouse.x += (mouse.tx - mouse.x) * 0.06;
  mouse.y += (mouse.ty - mouse.y) * 0.06;
  const float = reduce ? 0 : Math.sin(time / 1000 * 0.9) * 0.18;

  // portrait phones: phone sits in the lower half, text above it
  const px = portrait ? 0 : state.nx * visW * 0.5;
  const py = portrait ? state.pny * visH : state.ny * visH * 0.5;
  const base = portrait ? Math.min(0.80, (visW * 0.74) / 7.3) : Math.min(1.0, (visH * 0.62) / MODEL_H) * 1.45;
  const sc = base * (portrait ? Math.min(state.s, 1.1) : state.s);

  rig.position.set(px, py + float, 0);
  rig.scale.setScalar(sc);
  sun.position.set(px, py, -4);
  sun.scale.setScalar(base * Math.min(state.s, 1.1));
  sun.material.uniforms.uT.value = reduce ? 0 : time / 1000 * 0.03;
  rig.rotation.set(state.rx + mouse.y * 0.06, state.ry + mouse.x * 0.10, state.rz);
  setScreen();
  renderer.clear();
  renderer.render(bgScene, camera);
  renderer.clearDepth();
  renderer.render(scene, camera);
}

gsap.ticker.add(render);
